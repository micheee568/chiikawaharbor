import * as THREE from "three";
import {ASceneController, ContextType, HitList} from "./ASceneController";
import {ASceneModel, SCENE_MODEL_CONSTANTS} from "./ASceneModel";
import {ASceneView} from "./ASceneView";
import {AGLSceneView, AGLSceneViewMap} from "./AGLSceneView";
import {ASceneViewsAndTargets} from "./ASceneViewsAndTargets";
import {AModelGraph} from "./AModelGraph";
import {ACameraModel3D, ACameraView} from "./camera";
import {ANodeModel} from "./nodeModel";
import {ANodeView} from "./nodeView";
import {AGroupNodeView} from "./nodeView/AGroupNodeView";
import {AGLNodeView, AGL_NODE_VIEW_USERDATA_KEY} from "./nodeView/AGLNodeView";
import {ClassInterface} from "../basictypes";
import {AGLContext} from "../rendering/context/AGLContext";
import {ARenderTarget} from "../rendering/target/ARenderTarget";
import type {ARenderTargetSizeMode} from "../rendering/target/ARenderTarget";
import {APingPongTarget} from "../rendering/target/APingPongTarget";
import {Quaternion} from "../math";
import {ALabel} from "../base";
import type {AInteractionEvent} from "../interaction";
import {ARenderPass, findPassAtCursor} from "./ARenderPass";
import {ADebugTargetPass} from "./ADebugTargetPass";
import type {ADebugTargetLayout} from "./ADebugTargetPass";
import {CheckAAppState} from "../appstate/AAppState";
import type {AModelInterface} from "../base";
import type {ARenderWindow} from "../rendering/context/ARenderWindow";

/**
 * Options for `AGLSceneController.addRenderTarget(name, options)`.
 *
 * Size: give `width` and `height` for a fixed-size target, or `scale` for a managed target that follows the canvas's
 * drawing-buffer size (CSS size × `devicePixelRatio` × `scale`) and is resized with the window. With neither, the
 * target is managed at `scale: 1`.
 */
export interface AddRenderTargetOptions {
    /** Fixed width in pixels (use with `height`). */
    width?: number;
    /** Fixed height in pixels (use with `width`). */
    height?: number;
    /** Managed size: this fraction of the canvas's drawing-buffer size. */
    scale?: number;
    /** Add a depth texture (`target.depthTexture`). Default `false`. */
    depth?: boolean;
    /** Color format: `"float"` (float RGBA, the default) or `"rgba8"` (8-bit RGBA). */
    format?: "float" | "rgba8";
}

/**
 * Abstract scene controller for Three.js (WebGL) scenes.
 *
 * Adds render passes on top of {@link ASceneController}: an ordered list of {@link ARenderPass}es, each drawing a
 * scene view (or a raw scene) through a camera into a viewport of the canvas or of a render target. Every scene gets
 * one full-canvas pass automatically (`mainRenderPass`); add more for split screens, mini-maps, HUDs, mirrors, and
 * post-processing. A frame is drawn by calling `renderPasses(context)` from `onAnimationFrameCallback` (the starter's
 * `ABasicSceneController` does this). Also provides Three.js raycast picking and named render targets (fixed-size or
 * managed, i.e. following the canvas size).
 */
@ALabel("AGLSceneController")
export abstract class AGLSceneController extends ASceneController {
    static readonly contextType = ContextType.THREEJS;
    get contextType(): ContextType { return ContextType.THREEJS; }

    protected _sceneViewsAndTargets!: ASceneViewsAndTargets;
    _currentRenderTarget: ARenderTarget | null = null;

    // ── Render passes ─────────────────────────────────────────────────────────
    protected _renderPasses: ARenderPass[] = [];
    protected _mainRenderPass: ARenderPass | undefined = undefined;
    /** The controller's ordered render-pass list. A single-pass scene has exactly one entry here, created
     * automatically in `initRendering()` if nothing added one first -- see `_initDefaultRenderPassIfNone`. */
    get renderPassList(): ARenderPass[] {
        return this._renderPasses;
    }

    /**
     * The main pass: the pass whose camera and scene view `cameraView`, `getThreeJSCamera()`, `cameraViewForPass()`,
     * and `getNodeViewAtCursor(event)` use when no pass is given. It is, in order of preference: the pass set with
     * `setMainRenderPass`; the automatic default pass, if one was created; otherwise the first pass in the list that
     * draws a scene view. Being the main pass is separate from draw order, so inserting a pass at position 0 (a mirror
     * or shadow pass that must draw first) doesn't change it. Throws before `initRendering()` has run.
     */
    get mainRenderPass(): ARenderPass {
        if (this._mainRenderPass && this._renderPasses.includes(this._mainRenderPass)) {
            return this._mainRenderPass;
        }
        const firstSceneViewPass = this._renderPasses.find(p => p.drawsSceneView);
        if (firstSceneViewPass) return firstSceneViewPass;
        throw new Error("No scene-view render pass yet -- mainRenderPass is only available after initRendering() runs.");
    }

    /**
     * Makes `pass` the main pass (see `mainRenderPass`). `pass` must already be in the list and must draw a scene view
     * (a full-screen or other raw-scene pass has no camera model to pick through). Use this in a scene that builds its
     * own pass list in `initModelViewSpecs()` when the main pass isn't the first scene-view pass.
     */
    setMainRenderPass(pass: ARenderPass | string): void {
        const resolved = typeof pass === "string" ? this.getRenderPass(pass) : pass;
        if (!resolved || !this._renderPasses.includes(resolved)) {
            throw new Error(`setMainRenderPass: pass ${typeof pass === "string" ? `"${pass}"` : `"${pass.name}"`} is not in the render-pass list.`);
        }
        if (!resolved.drawsSceneView) {
            throw new Error(`setMainRenderPass: pass "${resolved.name}" doesn't draw a scene view, so it can't be the main pass.`);
        }
        this._mainRenderPass = resolved;
    }

    /** Returns the pass named `name`, or `undefined` if there is none. */
    getRenderPass(name: string): ARenderPass | undefined {
        return this._renderPasses.find(p => p.name === name);
    }

    /** Adds a render pass at the end of the list, or at index `position`, and returns it. Passes draw in list order,
     * so later passes draw on top. Throws if a pass with the same name is already in the list. */
    addRenderPass<P extends ARenderPass>(pass: P, position?: number): P {
        if (this.getRenderPass(pass.name)) {
            throw new Error(`A render pass named "${pass.name}" already exists. Pass names must be unique (see getRenderPass).`);
        }
        if (position === undefined) {
            this._renderPasses.push(pass);
        } else {
            this._renderPasses.splice(position, 0, pass);
        }
        return pass;
    }

    /** Removes `pass` (or the pass named `pass`) from the list. Returns whether it was there. If it was the pass set
     * with `setMainRenderPass`, `mainRenderPass` falls back as described there. */
    removeRenderPass(pass: ARenderPass | string): boolean {
        const resolved = typeof pass === "string" ? this.getRenderPass(pass) : pass;
        if (!resolved) return false;
        const i = this._renderPasses.indexOf(resolved);
        if (i < 0) return false;
        this._renderPasses.splice(i, 1);
        if (this._mainRenderPass === resolved) this._mainRenderPass = undefined;
        return true;
    }

    /** Adds a single full-canvas pass that draws `mainSceneView` through `model.cameraModel`, and makes it the main
     * pass, unless a pass was already added (for example, in `initModelViewSpecs()`). Called once, from
     * `initRendering()`. */
    protected _initDefaultRenderPassIfNone(): void {
        if (this._renderPasses.length > 0) return;
        this._mainRenderPass = this.addRenderPass(new ARenderPass({
            name: SCENE_MODEL_CONSTANTS.MAIN_MODEL_GRAPH_KEY,
            sceneView: this.mainSceneView,
            cameraModel: this.cameraModel,
        }));
    }

    /** Renders every visible pass in order, each into its own viewport (of the canvas or of its target) with its own
     * clear flags. First resizes managed render targets to the canvas if needed. Afterwards switches back to the
     * canvas (`currentRenderTarget` becomes `null`), restores the full-canvas viewport, and turns scissor testing off,
     * so whatever draws next goes to the screen and doesn't inherit the last pass's clipped region. Called once per
     * frame from `onAnimationFrameCallback`. */
    renderPasses(context: AGLContext): void {
        this.syncManagedRenderTargets(context);
        for (const pass of this._renderPasses) {
            pass.render(context, this);
        }
        const debugPass = this._debugTargetPass;
        if (debugPass && debugPass.visible) {
            const src = debugPass.source;
            if (src && src.kind === "depth") {
                debugPass.depthCamera = this._cameraForTarget(src.target);
            }
            debugPass.render(context, this);
        }
        this.setCurrentRenderTarget(null);
        context.setScissorTest(false);
        const shape = context.getShape();
        context.setViewport(0, 0, shape.x, shape.y);
    }

    constructor(model: ASceneModel) {
        super(model);
        this._sceneViewsAndTargets = new ASceneViewsAndTargets();
    }

    /** The container holding this controller's scene views and render targets. */
    getSceneViewsAndTargets(): ASceneViewsAndTargets {
        return this._sceneViewsAndTargets;
    }

    /** All scene views, keyed by name (the main one is `SCENE_MODEL_CONSTANTS.MAIN_MODEL_GRAPH_KEY`). */
    get sceneViews(): AGLSceneViewMap {
        return this.getSceneViewsAndTargets().sceneViews;
    }

    private _getSceneView(name: string): AGLSceneView | undefined {
        return this.sceneViews.get(name);
    }

    /** The scene view for the main model graph. Throws if it hasn't been created yet. */
    get mainSceneView(): AGLSceneView {
        return this.getSceneView(SCENE_MODEL_CONSTANTS.MAIN_MODEL_GRAPH_KEY);
    }

    /** Returns the scene view with the given name (the main one if omitted). Throws if there is none. */
    getSceneView(name?: string): AGLSceneView {
        const key = name ?? SCENE_MODEL_CONSTANTS.MAIN_MODEL_GRAPH_KEY;
        const view = this._getSceneView(key);
        if (view) return view;
        throw new Error(`No scene view named ${key}`);
    }

    /** Same as `mainSceneView`. */
    get view(): AGLSceneView {
        return this.mainSceneView;
    }

    // initSceneViews is inherited from ASceneController; it calls createSceneView (below) once per model graph.

    /** Creates an {@link AGLSceneView} named `name` for `modelGraph`. Throws if the name is already taken. */
    createSceneView(name: string, modelGraph: AModelGraph): AGLSceneView {
        return this.getSceneViewsAndTargets().createSceneView(this, name, modelGraph) as AGLSceneView;
    }

    mapOverSceneViews(f: (view: ASceneView) => void): void {
        this.getSceneViewsAndTargets().mapOverSceneViews(f as (v: AGLSceneView) => void);
    }

    initViewSubscriptions(): void {
        this.mapOverSceneViews((view: ASceneView) => {
            view.initModelGraphSubscriptions();
        });
    }

    /**
     * Turns off the renderer's auto-clear (passes clear for themselves), adds the default render pass if none was
     * added, subscribes the scene views to their model graphs, then runs `_beforeInitScene` and `initScene`.
     */
    async initRendering(): Promise<void> {
        (this.context as AGLContext).setAutoClear(false);
        this.context.clear();
        this._initDefaultRenderPassIfNone();
        this.initViewSubscriptions();
        this._beforeInitScene(this.context);
        await this.initScene();
        this.readyToRender = true;
    }

    // addModelViewSpec is inherited from ASceneController: it forwards to every scene view (or the one named).

    /** The Three.js group view: `AGroupNodeView` (an empty `THREE.Group` carrying the node's transform). */
    getGroupViewClass(modelClass: ClassInterface<ANodeModel>): ClassInterface<ANodeView> {
        return AGroupNodeView;
    }

    // ── Render targets ────────────────────────────────────────────────────────
    /** Render targets added with `addRenderTarget`, in the order they were added. They are freed with the scene. */
    get renderTargets() { return this.getSceneViewsAndTargets().renderTargets; }
    /** The render target the renderer is drawing into (set with `setCurrentRenderTarget`), or `null` for the canvas. */
    get currentRenderTarget() { return this._currentRenderTarget; }

    /**
     * Creates a render target, registers it with this controller (so it has a name, shows up in the render-target
     * debug view, and is freed with the scene), and returns it. Three forms:
     * - `addRenderTarget(name, options?)`: a named target. See {@link AddRenderTargetOptions}; with no size given, it
     *   is a managed full-resolution target that follows the canvas size.
     * - `addRenderTarget(name, target)`: registers a target you created yourself under `name`.
     * - `addRenderTarget(width, height)`: an unnamed fixed-size float RGBA target (the original form), given an
     *   automatic name (`target0`, `target1`, ...).
     *
     * Throws if `name` is already taken. Look targets up with `getRenderTarget(name)`.
     */
    addRenderTarget(width: number, height: number): ARenderTarget;
    addRenderTarget(name: string, options?: AddRenderTargetOptions | ARenderTarget): ARenderTarget;
    addRenderTarget(a: number | string, b?: number | AddRenderTargetOptions | ARenderTarget): ARenderTarget {
        const container = this.getSceneViewsAndTargets();
        if (typeof a === "number") {
            const target = ARenderTarget.CreateFloatRGBA(a, b as number);
            return this._registerTarget(container.uniqueTargetName("target"), target);
        }
        if (b instanceof ARenderTarget) {
            return this._registerTarget(a, b);
        }
        const options: AddRenderTargetOptions = (b as AddRenderTargetOptions | undefined) ?? {};
        if (container.getRenderTarget(a)) {
            throw new Error(`A render target named "${a}" already exists.`);
        }
        let sizeMode: ARenderTargetSizeMode | undefined;
        let width: number, height: number;
        if (options.width !== undefined && options.height !== undefined) {
            width = options.width;
            height = options.height;
        } else {
            sizeMode = {scale: options.scale ?? 1};
            [width, height] = this._managedTargetSize(sizeMode);
        }
        const target = options.format === "rgba8" ?
            ARenderTarget.CreateRGBA8(width, height) : ARenderTarget.CreateFloatRGBA(width, height);
        target.sizeMode = sizeMode;
        if (options.depth) target.addDepthTexture();
        return this._registerTarget(a, target);
    }

    protected _registerTarget(name: string, target: ARenderTarget): ARenderTarget {
        this.getSceneViewsAndTargets().addNamedRenderTarget(name, target);
        this._refreshRenderTargetDebugOptions();
        return target;
    }

    /** Frees `target` (or the target named `target`) and removes it from `renderTargets`. Returns whether it was
     * registered. */
    removeRenderTarget(target: ARenderTarget | string): boolean {
        const resolved = typeof target === "string" ? this.getRenderTarget(target) : target;
        if (!resolved) return false;
        const removed = this.getSceneViewsAndTargets().removeRenderTarget(resolved);
        if (removed) this._refreshRenderTargetDebugOptions();
        return removed;
    }

    // ── Render-target debug view ──────────────────────────────────────────────
    protected _debugTargetPass: ADebugTargetPass | undefined = undefined;
    protected _debugViewControlName: string | undefined = undefined;
    static readonly DEBUG_VIEW_OFF = "Off";
    static readonly DEBUG_VIEW_LAYOUTS: {[label: string]: ADebugTargetLayout} = {"Full screen": "full", "Inset": "inset"};

    /** The render-target debug view's pass, if `enableRenderTargetDebugView` has been called. It is drawn after every
     * pass in `renderPassList` and is not part of that list. */
    get renderTargetDebugPass(): ADebugTargetPass | undefined {
        return this._debugTargetPass;
    }

    /**
     * Turns on the render-target debug view: a pass, drawn after all others, that shows any registered render
     * target's color texture or depth texture, full screen or as an inset. Adds three control-panel controls (named
     * from `controlName`, default `"Show Target"`): a dropdown listing `"Off"`, every target, and every target's depth
     * (`"<name> (depth)"`); a layout dropdown (`"<controlName> Layout"`); and an exposure slider
     * (`"<controlName> Exposure"`, 0–50) that scales color and linearized depth. The target list updates as targets are added or freed. Depth is linearized with
     * the camera of the pass that writes the target. Call it from `initRendering()`, after creating targets or
     * before; returns the pass. Calling it again returns the same pass.
     */
    enableRenderTargetDebugView(options?: { controlName?: string, layout?: ADebugTargetLayout }): ADebugTargetPass {
        if (this._debugTargetPass) return this._debugTargetPass;
        const pass = new ADebugTargetPass();
        pass.setLayout(options?.layout ?? "full");
        this._debugTargetPass = pass;
        const appState = CheckAAppState();
        if (!appState) return pass;
        const name = options?.controlName ?? "Show Target";
        this._debugViewControlName = name;
        const layoutName = `${name} Layout`;
        const exposureName = `${name} Exposure`;
        const layoutLabels = Object.keys(AGLSceneController.DEBUG_VIEW_LAYOUTS);
        const initialLayout = layoutLabels.find(l => AGLSceneController.DEBUG_VIEW_LAYOUTS[l] === pass.layout) ?? layoutLabels[0];
        appState.setSelectionControl(name, AGLSceneController.DEBUG_VIEW_OFF, this.renderTargetDebugOptions());
        appState.setSelectionControl(layoutName, initialLayout, layoutLabels);
        appState.addSliderIfMissing(exposureName, 1, 0, 50, 0.01);
        this.subscribeToAppState(name, (v: any) => this.showInRenderTargetDebugView(v));
        this.subscribeToAppState(layoutName, (v: any) => {
            const layout = AGLSceneController.DEBUG_VIEW_LAYOUTS[v];
            if (layout && this._debugTargetPass) this._debugTargetPass.setLayout(layout);
        });
        this.subscribeToAppState(exposureName, (v: any) => {
            if (this._debugTargetPass && typeof v === "number") this._debugTargetPass.exposure = v;
        });
        const exposure = appState.getState(exposureName);
        if (typeof exposure === "number") pass.exposure = exposure;
        return pass;
    }

    /** The debug view's dropdown options: `"Off"`, then each target's name, followed by `"<name> (depth)"` for targets
     * with a depth texture. */
    renderTargetDebugOptions(): string[] {
        const options = [AGLSceneController.DEBUG_VIEW_OFF];
        for (const t of this.renderTargets) {
            options.push(t.name);
            if (t.hasDepth) options.push(`${t.name} (depth)`);
        }
        return options;
    }

    /** Shows the option named `option` (one of `renderTargetDebugOptions()`) in the debug view; `"Off"`, an unknown
     * name, or `undefined` hides it. Does nothing if the debug view isn't enabled. */
    showInRenderTargetDebugView(option: string | undefined): void {
        const pass = this._debugTargetPass;
        if (!pass) return;
        if (!option || option === AGLSceneController.DEBUG_VIEW_OFF) {
            pass.setSource(undefined);
            return;
        }
        const depthSuffix = " (depth)";
        const isDepth = option.endsWith(depthSuffix);
        const targetName = isDepth ? option.slice(0, -depthSuffix.length) : option;
        const target = this.getRenderTarget(targetName);
        if (!target || (isDepth && !target.hasDepth)) {
            pass.setSource(undefined);
            return;
        }
        pass.setSource({target, kind: isDepth ? "depth" : "color"});
    }

    /** The Three.js camera of the first scene-view pass that draws into `target` (directly, or as either half of a
     * ping-pong pair), or the main pass's camera if no pass does. Used to linearize depth in the debug view. */
    protected _cameraForTarget(target: ARenderTarget): THREE.Camera | undefined {
        for (const pass of this._renderPasses) {
            const rt: any = pass.renderTarget;
            if (!rt) continue;
            const writes = rt === target || (rt instanceof APingPongTarget && rt.targets.includes(target));
            if (writes) {
                try { return pass.getThreeJSCamera(this); } catch (e) { return undefined; }
            }
        }
        try { return this.getThreeJSCamera(); } catch (e) { return undefined; }
    }

    /** Rebuilds the debug view's dropdown after targets change, keeping the current selection if it still exists
     * (otherwise selecting "Off"). */
    protected _refreshRenderTargetDebugOptions(): void {
        const name = this._debugViewControlName;
        if (!this._debugTargetPass || name === undefined) return;
        const appState = CheckAAppState();
        if (!appState) return;
        const options = this.renderTargetDebugOptions();
        const current = appState.getState(name);
        const value = options.includes(current) ? current : AGLSceneController.DEBUG_VIEW_OFF;
        appState.setSelectionControlOptionsAndValue(name, value, options);
        this.showInRenderTargetDebugView(value);
    }

    /**
     * Creates a ping-pong pair (two targets with the same options, registered as `<name>.a` and `<name>.b`) for
     * feedback effects; see {@link APingPongTarget}.
     */
    addPingPongTarget(name: string, options?: AddRenderTargetOptions): APingPongTarget {
        const a = this.addRenderTarget(`${name}.a`, options);
        const b = this.addRenderTarget(`${name}.b`, options);
        return new APingPongTarget(name, a, b);
    }

    /** Returns the render target registered under `name`, or `undefined` if there is none. */
    getRenderTarget(name: string): ARenderTarget | undefined {
        return this.getSceneViewsAndTargets().getRenderTarget(name);
    }

    /** The canvas's drawing-buffer size (CSS size × `devicePixelRatio`), which managed targets scale from. Falls back
     * to `[1, 1]` before the context exists. */
    protected _drawingBufferSize(): [number, number] {
        const renderer = (this.context as AGLContext | undefined)?.renderer;
        if (!renderer) return [1, 1];
        const v = new THREE.Vector2();
        renderer.getDrawingBufferSize(v);
        return [Math.max(1, v.x), Math.max(1, v.y)];
    }

    protected _managedTargetSize(sizeMode: ARenderTargetSizeMode): [number, number] {
        const [w, h] = this._drawingBufferSize();
        return [Math.max(1, Math.floor(w * sizeMode.scale)), Math.max(1, Math.floor(h * sizeMode.scale))];
    }

    /** Resizes every managed render target to the canvas's current drawing-buffer size, if it changed. Called at the
     * start of `renderPasses` and from `onWindowResize`, so managed targets always match the canvas. */
    syncManagedRenderTargets(context?: AGLContext): void {
        const renderer = (context ?? (this.context as AGLContext | undefined))?.renderer;
        if (!renderer) return;
        const v = new THREE.Vector2();
        renderer.getDrawingBufferSize(v);
        for (const t of this.renderTargets) {
            if (t.isManaged) t.resizeToDrawingBuffer(v.x, v.y);
        }
    }

    /** Resizes the context and camera (see `ASceneController.onWindowResize`), then the managed render targets. */
    onWindowResize(renderWindow?: ARenderWindow): void {
        super.onWindowResize(renderWindow);
        this.syncManagedRenderTargets();
    }

    /**
     * Makes the renderer draw into `renderTarget`, or into the canvas if it is `undefined`/`null`.
     * `currentRenderTarget` follows: it is `renderTarget`, or `null` after switching back to the canvas.
     */
    setCurrentRenderTarget(renderTarget?: ARenderTarget | null): void {
        if (renderTarget !== undefined && renderTarget !== null) {
            (this.context as AGLContext).setRenderTarget(renderTarget.target);
            this._currentRenderTarget = renderTarget;
        } else {
            (this.context as AGLContext).setRenderTarget(null);
            this._currentRenderTarget = null;
        }
    }

    // ── Three.js-specific extras ──────────────────────────────────────────────
    /** The Three.js WebGL renderer. */
    get renderer(): THREE.WebGLRenderer {
        return (this.context as AGLContext).renderer;
    }

    /**
     * Returns the Three.js camera for `cameraModel`, or, with no `cameraModel`, the camera of `pass` (of
     * `mainRenderPass` if `pass` is also omitted). If both are given, `cameraModel` is used, and its view is looked
     * up in `pass`'s scene view.
     */
    getThreeJSCamera(cameraModel?: ACameraModel3D, pass?: ARenderPass) {
        if (cameraModel !== undefined) {
            const views = this.getViewListForModel(cameraModel, pass);
            return (views[0] as ACameraView).threeJSCamera;
        }
        return this.cameraViewForPass(pass).threeJSCamera;
    }

    /**
     * Returns the {@link ACameraView} for `pass`'s camera model, or for `mainRenderPass`'s if `pass` is omitted or
     * doesn't draw a scene view. The view is looked up in the pass's own scene view first; if that scene view has no
     * camera view (a view with a `threeJSCamera`) for the model (for example, a second scene view whose default view class is a plain group), it is
     * looked up in the main scene view.
     */
    cameraViewForPass(pass?: ARenderPass): ACameraView {
        const resolvedPass = (pass && pass.drawsSceneView) ? pass : this.mainRenderPass;
        const cameraModel = resolvedPass.cameraModel!;
        // Any view with a `threeJSCamera` counts (ACameraView or a custom camera view), as the old lookup's cast did.
        const isCameraView = (v: any): v is ACameraView => !!v && (v instanceof ACameraView || "threeJSCamera" in v);
        const own = resolvedPass.sceneView?.getViewListForModel(cameraModel)[0];
        if (isCameraView(own)) return own;
        const main = this.mainSceneView.getViewListForModel(cameraModel)[0];
        if (isCameraView(main)) return main;
        throw new Error(`No camera view for render pass "${resolvedPass.name}"'s camera model in its scene view or the main scene view.`);
    }

    /** The camera view for `mainRenderPass`'s camera (same as `cameraViewForPass()`). */
    get cameraView(): ACameraView {
        return this.cameraViewForPass();
    }

    /** Returns the views of `model` in `pass`'s scene view, or in the main scene view if `pass` is omitted. A pass can
     * show the same graph through a second scene view with different view classes, so a model can have different
     * views in different passes. */
    getViewListForModel(model: AModelInterface, pass?: ARenderPass) {
        const sceneView = pass?.sceneView ?? this.mainSceneView;
        return sceneView.getViewListForModel(model);
    }

    /**
     * Returns the `THREE.Scene` of the scene view with the given name (the main one if omitted). Scene views are
     * named after their model graphs. To get a render pass's scene, use `pass.sceneView.threeJSScene`.
     * @param sceneViewName the scene view's name (its model graph's name)
     */
    getThreeJSScene(sceneViewName?: string) {
        const key = sceneViewName ?? SCENE_MODEL_CONSTANTS.MAIN_MODEL_GRAPH_KEY;
        return this.getSceneView(key).threeJSScene;
    }

    /** Rotates the background (e.g. a cube-map sky) of every scene view by `transform`. */
    setBackgroundTransform(transform: Quaternion): void {
        this.sceneViews.setCommonBackgroundTransform(transform);
    }

    // ── Hit detection / picking ───────────────────────────────────────────────
    protected _raycaster: THREE.Raycaster = new THREE.Raycaster();

    /**
     * Returns the topmost visible, interactive pass whose viewport contains `event`'s cursor, or `undefined` if none
     * does. Passes are checked in reverse draw order, and passes with `interactive: false` are skipped. See
     * {@link findPassAtCursor}.
     */
    getPassAtCursor(event: AInteractionEvent): ARenderPass | undefined {
        return findPassAtCursor(this._renderPasses, event);
    }

    /**
     * Three.js picking: raycasts from the camera through the cursor and returns the pickable node views hit,
     * front-to-back (see {@link ASceneController.getNodeViewAtCursor}). The depth number is the ray's hit distance.
     *
     * With no `pass`, raycasts with the canvas-wide `event.ndcCursor` through the main pass's camera against the
     * main scene view. With a `pass`, uses that pass's camera and scene view and its local NDC
     * (`pass.localNDCCursor(event)`). In a multi-pass scene, find the pass under the cursor with
     * `getPassAtCursor(event)` first, then pass it in here.
     */
    getNodeViewAtCursor(event: AInteractionEvent, firstPickOnly: boolean = true, pass?: ARenderPass): HitList {
        if (pass && !pass.drawsSceneView) return [];
        const ndc = pass ? pass.localNDCCursor(event) : event.ndcCursor;
        if (!ndc) return [];
        // ndc is already X-right/Y-up, range ~[-1,1] — exactly THREE.Raycaster.setFromCamera's convention. No
        // conversion needed, whichever source (canvas-global or pass-local) it came from.
        this._raycaster.setFromCamera(
            new THREE.Vector2(ndc.x, ndc.y),
            this.getThreeJSCamera(undefined, pass)
        );
        const scene = pass ? pass.getThreeJSScene() : this.getThreeJSScene();
        const hits = this._raycaster.intersectObjects(scene.children, true);
        const results: HitList = [];
        const seen = new Set<AGLNodeView>();
        for (const hit of hits) {
            const view = this._resolveViewFromObject3D(hit.object);
            if (!view || seen.has(view)) continue;
            seen.add(view);
            results.push([view, hit.distance]);
            if (firstPickOnly) return results;
        }
        return results;
    }

    private _resolveViewFromObject3D(object: THREE.Object3D | null): AGLNodeView | undefined {
        let current: THREE.Object3D | null = object;
        while (current) {
            const view = current.userData[AGL_NODE_VIEW_USERDATA_KEY] as AGLNodeView | undefined;
            if (view && view.model.pickable) return view;
            current = current.parent;
        }
        return undefined;
    }

    /** Sets a cube texture as the background of every scene view. Does nothing if `allSceneViews` is false. */
    _setBackgroundCubeTexture(cubeTexture: THREE.CubeTexture, allSceneViews = true): void {
        if (allSceneViews) {
            this.sceneViews._setBackgroundCubeTexture(cubeTexture);
        }
    }

    _releaseSceneViews(): void {
        this._sceneViewsAndTargets.releaseSceneViews();
    }

    /** Frees every registered render target and empties the list. Called when the scene's model is unset. */
    _releaseRenderTargets(): void {
        this._sceneViewsAndTargets.releaseTargets();
    }

    /** Releases subscriptions, scene views, and render targets, and empties the render-pass list (its passes refer to
     * the released scene views), so setting a new model and re-running initialization starts from a clean list. */
    protected _unSetModel(): void {
        this.clearSubscriptions();
        this.view.release();
        this._releaseSceneViews();
        this._releaseRenderTargets();
        this._renderPasses = [];
        this._mainRenderPass = undefined;
        this._currentRenderTarget = null;
        this._debugTargetPass?.dispose();
        this._debugTargetPass = undefined;
        this._debugViewControlName = undefined;
    }

    /** Subscribes the scene view named `sceneViewName` to `modelGraph`. */
    _connectSceneViewToModelGraph(sceneViewName: string, modelGraph: AModelGraph): void {
        const sceneView = this.getSceneView(sceneViewName);
        sceneView?._subscribeToModelGraph(modelGraph);
    }
}
