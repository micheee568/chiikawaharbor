/**
 * @file Render passes for Three.js scenes. Two.js scenes have no render passes; they render their single scene view
 * directly.
 */
import * as THREE from "three";
import {RewireSharedLightUniforms} from "../rendering/context/SharedLightUniforms";
import type {AGLContext} from "../rendering/context/AGLContext";
import type {AGLSceneController} from "./AGLSceneController";
import type {AGLSceneView} from "./AGLSceneView";
import type {ANodeModel} from "./nodeModel";
import type {CameraModelInterface} from "./camera";
import type {ARenderTarget} from "../rendering/target/ARenderTarget";
import type {APingPongTarget} from "../rendering/target/APingPongTarget";
import type {ATexture} from "../rendering/ATexture";
import type {AMaterial} from "../rendering/material/AMaterial";
import type {AGLNodeView} from "./nodeView/AGLNodeView";
import type {AInteractionEvent} from "../interaction";
import type {Vec2} from "../math";

/** Something a pass can draw: a raw `THREE.Scene`, or anything with `getThreeJSScene()` (e.g. `ASceneElement`). */
export type ARenderPassSceneSource = THREE.Scene | { getThreeJSScene(): THREE.Scene };
/** A camera a pass can draw through: a raw `THREE.Camera`, or anything with `getThreeJSCamera()` (e.g.
 * `ACameraElement`). */
export type ARenderPassCameraSource = THREE.Camera | { getThreeJSCamera(): THREE.Camera };
/** Where a pass draws: a render target, a ping-pong pair (the pass draws into its `write` target), or the canvas. */
export type ARenderPassTarget = ARenderTarget | APingPongTarget;
/**
 * A texture input for a pass (see {@link ARenderPassParams.inputs}): a render target (its color texture), a
 * ping-pong pair (its `read` target's color texture), an `ATexture` (for example `target.depthTexture`), or a
 * function returning one of those, evaluated every frame.
 */
export type ARenderPassInput =
    ARenderTarget | APingPongTarget | ATexture | undefined |
    (() => ARenderTarget | APingPongTarget | ATexture | undefined);
/** A material a pass can bind inputs on: an `AShaderMaterial`/`AMaterial` with `setTexture`, or a raw
 * `THREE.ShaderMaterial` (input `name` is bound to its uniform `{name}Map`, matching `AShaderMaterial.setTexture`). */
export type ARenderPassInputMaterial = AMaterial | THREE.ShaderMaterial;
/** A per-pass hook. */
export type ARenderPassHook = (pass: ARenderPass, controller: AGLSceneController) => void;
/** A per-pass view filter: return `false` for views this pass should not draw. */
export type ARenderPassViewFilter = (view: AGLNodeView, pass: ARenderPass) => boolean;

/**
 * Settings for a new {@link ARenderPass}. `name` is required. A pass draws one of two kinds of source:
 * - a **scene view** (`sceneView` + `cameraModel`): the model graph, as most passes do; or
 * - a **raw scene** (`scene` + `camera`): a `THREE.Scene`/`ASceneElement` and a `THREE.Camera`/`ACameraElement` that
 *   aren't backed by models, as a full-screen post-process pass does (see `AFullScreenPass`).
 */
export interface ARenderPassParams {
    /** Identifies the pass. Must be unique within a controller (`addRenderPass` throws on a duplicate); look a pass up
     * with `AGLSceneController.getRenderPass(name)`. Does not have to match a scene view's own name. */
    name: string;
    /** The graph/backend-scene mapping this pass draws. Several passes may share one (a mini-map re-rendering the
     * same world through a second camera) or use separate views over the same graph (needed when a pass wants
     * different materials, e.g. a second pass whose node views draw every node with a flat color). */
    sceneView?: AGLSceneView;
    /** The camera this pass renders through. Does not have to be the scene's main `cameraModel`; a mini-map pass
     * typically uses a second camera. Its view is looked up in this pass's scene view, falling back to the main scene
     * view (see `AGLSceneController.cameraViewForPass`). Required with `sceneView`. */
    cameraModel?: ANodeModel & CameraModelInterface;
    /** A raw scene to draw instead of a scene view (with `camera`). */
    scene?: ARenderPassSceneSource;
    /** The camera for `scene`. */
    camera?: ARenderPassCameraSource;
    /** Normalized viewport `[x, y, w, h]`, each in `[0, 1]`, in the same (bottom-up) convention
     * `THREE.WebGLRenderer.setViewport` uses. Defaults to the full canvas (or the full target, for an offscreen
     * pass: an offscreen pass's viewport is a fraction of its target, not of the canvas). */
    viewport?: [number, number, number, number];
    /** Whether this pass clears the color buffer before drawing. Default `true`. */
    clearColor?: boolean;
    /** Whether this pass clears the depth buffer before drawing. Default `true`. A HUD pass drawn on top of
     * another pass's pixels typically sets `clearColor: false` and keeps depth clearing on. */
    clearDepth?: boolean;
    /** Render to this target instead of the canvas, or `undefined`/`null` for the canvas (default). With an
     * `APingPongTarget`, the pass renders into its `write` target. */
    renderTarget?: ARenderPassTarget | null;
    /** Whether `renderPasses()` draws this pass at all. Default `true`. Also the way to turn a pass on and off. */
    visible?: boolean;
    /** Whether this pass takes part in cursor hit-testing (see {@link findPassAtCursor}). Default `true`. Set it to
     * `false` for a display-only pass, so the cursor reaches the pass drawn under it. Offscreen passes (with a
     * `renderTarget`) are never hit-tested, whatever this says. */
    interactive?: boolean;
    /** Runs just before the pass draws (after the visibility check), e.g. to move a mirror camera. */
    beforeRender?: ARenderPassHook;
    /** Runs just after the pass draws, e.g. to read back results. */
    afterRender?: ARenderPassHook;
    /**
     * Textures to bind before every draw, as `{name: input}`. Each is bound with `inputMaterial.setTexture(name,
     * texture)` (so the shader reads `{name}Map`, `{name}MapProvided`, `{name}Size`). Re-bound every frame, so a
     * ping-pong pair's current `read` target and a resized target's size are always current.
     */
    inputs?: { [name: string]: ARenderPassInput };
    /** The material `inputs` are bound on. `AFullScreenPass` sets this to its own material. */
    inputMaterial?: ARenderPassInputMaterial;
    /** If the target is an `APingPongTarget`, call its `swap()` after this pass draws. Default `false`. */
    autoSwap?: boolean;
    /** Models whose views this pass doesn't draw (views in this pass's own scene view; the models are unchanged, so
     * other passes and windows still draw them). See {@link ARenderPass.render}. */
    hide?: ANodeModel[];
    /** A predicate over this pass's node views; views it returns `false` for aren't drawn by this pass. */
    viewFilter?: ARenderPassViewFilter;
}

function _isPingPong(t: any): t is APingPongTarget {
    return !!t && typeof t.swap === "function" && "write" in t && "read" in t;
}

function _isRenderTarget(t: any): t is ARenderTarget {
    return !!t && "targetTexture" in t && "target" in t;
}

/**
 * One entry in an {@link AGLSceneController}'s ordered render list: a source to draw (a scene view through a camera
 * model, or a raw scene through a raw camera), a viewport, clear flags, an optional render target, and optional
 * per-pass hooks, texture inputs, and view hiding. Use several passes for a mini-map, a HUD, a split screen, a
 * mirror, or a post-process. Every Three.js scene gets one full-canvas pass automatically
 * (`AGLSceneController.mainRenderPass`); add others with `AGLSceneController.addRenderPass`.
 * @example
 * this.addRenderPass(new ARenderPass({
 *     name: "minimap",
 *     sceneView: this.mainSceneView,
 *     cameraModel: minimapCamera,
 *     viewport: [0.75, 0.75, 0.25, 0.25],
 * }));
 */
export class ARenderPass {
    name: string;
    sceneView?: AGLSceneView;
    cameraModel?: ANodeModel & CameraModelInterface;
    scene?: ARenderPassSceneSource;
    camera?: ARenderPassCameraSource;
    viewport: [number, number, number, number];
    clearColor: boolean;
    clearDepth: boolean;
    renderTarget: ARenderPassTarget | null;
    visible: boolean;
    interactive: boolean;
    inputs: { [name: string]: ARenderPassInput };
    inputMaterial?: ARenderPassInputMaterial;
    autoSwap: boolean;
    hide: ANodeModel[];
    viewFilter?: ARenderPassViewFilter;
    protected _beforeRenderHook?: ARenderPassHook;
    protected _afterRenderHook?: ARenderPassHook;

    constructor(params: ARenderPassParams) { // passes a scene adds are named with constants in a `static PassNames = {...}` object
        this.name = params.name;
        this.sceneView = params.sceneView;
        this.cameraModel = params.cameraModel;
        this.scene = params.scene;
        this.camera = params.camera;
        this.viewport = params.viewport ?? [0, 0, 1, 1];
        this.clearColor = params.clearColor ?? true;
        this.clearDepth = params.clearDepth ?? true;
        this.renderTarget = params.renderTarget ?? null;
        this.visible = params.visible ?? true;
        this.interactive = params.interactive ?? true;
        this.inputs = {...(params.inputs ?? {})};
        this.inputMaterial = params.inputMaterial;
        this.autoSwap = params.autoSwap ?? false;
        this.hide = [...(params.hide ?? [])];
        this.viewFilter = params.viewFilter;
        this._beforeRenderHook = params.beforeRender;
        this._afterRenderHook = params.afterRender;
        // A pass with neither a scene view nor a scene is allowed here, because subclasses (e.g. AFullScreenPass) set
        // `scene`/`camera` after calling super. `getThreeJSScene` throws if a pass is drawn without either.
    }

    /** Whether this pass draws a scene view (as opposed to a raw scene). Only scene-view passes can be the main
     * pass, take part in picking, or use `hide`/`viewFilter`. */
    get drawsSceneView(): boolean {
        return this.scene === undefined && this.sceneView !== undefined && this.cameraModel !== undefined;
    }

    /** The render target this pass draws into this frame (a ping-pong pair's `write` target), or `null` for the
     * canvas. */
    get writeTarget(): ARenderTarget | null {
        const t = this.renderTarget;
        if (!t) return null;
        return _isPingPong(t) ? t.write : t;
    }

    /** Whether this pass draws offscreen (into a render target) rather than to the canvas. */
    get isOffscreen(): boolean {
        return !!this.renderTarget;
    }

    /** Called just before the pass draws. The default runs the `beforeRender` hook from the params; subclasses can
     * override it (call `super.beforeRender` to keep the hook). */
    beforeRender(controller: AGLSceneController): void {
        this._beforeRenderHook?.(this, controller);
    }

    /** Called just after the pass draws. The default runs the `afterRender` hook from the params, then swaps a
     * ping-pong target if `autoSwap` is set. */
    afterRender(controller: AGLSceneController): void {
        this._afterRenderHook?.(this, controller);
        if (this.autoSwap && _isPingPong(this.renderTarget)) {
            this.renderTarget.swap();
        }
    }

    /**
     * This pass's viewport in pixels, given the full pixel size of whatever it draws into (`[width, height]`): the
     * canvas's size (`context.getShape()`) for an on-canvas pass, or the target's size for an offscreen pass.
     */
    pixelViewport(canvasShape: [number, number]): [number, number, number, number] {
        const [nx, ny, nw, nh] = this.viewport;
        const [cw, ch] = canvasShape;
        return [nx * cw, ny * ch, nw * cw, nh * ch];
    }

    /** Returns the `THREE.Scene` this pass draws: its raw `scene`, or its scene view's scene. */
    getThreeJSScene(): THREE.Scene {
        const s: any = this.scene;
        if (s !== undefined) {
            return (typeof s.getThreeJSScene === "function") ? s.getThreeJSScene() : s as THREE.Scene;
        }
        if (!this.sceneView) {
            throw new Error(`Render pass "${this.name}" has neither a scene view nor a scene to draw.`);
        }
        return this.sceneView.threeJSScene;
    }

    /** Returns the Three.js camera for this pass: its raw `camera`, or the view of its `cameraModel` (looked up with
     * `controller.cameraViewForPass(this)`: this pass's scene view first, then the main scene view). */
    getThreeJSCamera(controller: AGLSceneController): THREE.Camera {
        const c: any = this.camera;
        if (c !== undefined) {
            return (typeof c.getThreeJSCamera === "function") ? c.getThreeJSCamera() : c as THREE.Camera;
        }
        return controller.cameraViewForPass(this).threeJSCamera;
    }

    /**
     * Returns `event`'s cursor in this pass's own NDC (`[-1, 1]` across this pass's viewport), or `null` if the
     * cursor isn't over this pass's viewport. Wraps `AInteractionEvent.ndcCursorForViewport`.
     */
    localNDCCursor(event: AInteractionEvent): Vec2 | null {
        return event.ndcCursorForViewport(this.viewport);
    }

    /**
     * Returns the world-space point under `event`'s cursor as seen through this pass's own camera
     * (`cameraModel.ndcToWorld(localNDCCursor(event))`), or `undefined` if the cursor isn't over this pass's
     * viewport or the pass has no camera model. {@link ASceneController.getWorldCoordinatesOfCursorEvent} is the
     * single-camera equivalent, which always uses the scene's main camera and the canvas-wide NDC.
     */
    worldPointAtCursor(event: AInteractionEvent): Vec2 | undefined {
        if (!this.cameraModel) return undefined;
        const ndc = this.localNDCCursor(event);
        if (!ndc) return undefined;
        return this.cameraModel.ndcToWorld(ndc);
    }

    /** Binds every entry of `inputs` on `inputMaterial`. Called by `render` before each draw. */
    bindInputs(): void {
        const names = Object.keys(this.inputs);
        if (names.length === 0) return;
        const mat: any = this.inputMaterial;
        if (!mat) {
            throw new Error(`Render pass "${this.name}" has inputs but no inputMaterial to bind them on.`);
        }
        for (const name of names) {
            let input: any = this.inputs[name];
            if (typeof input === "function") input = input();
            let tex: ATexture | undefined;
            if (_isPingPong(input)) tex = input.read.targetTexture;
            else if (_isRenderTarget(input)) tex = input.targetTexture;
            else tex = input as ATexture | undefined;
            if (typeof mat.setTexture === "function") {
                mat.setTexture(name, tex);
            } else {
                // A raw THREE.ShaderMaterial, or an AniGraph material wrapping one.
                const uniforms = mat.uniforms ?? mat.threejs?.uniforms;
                if (!uniforms) {
                    throw new Error(`Render pass "${this.name}": its inputMaterial has no setTexture or uniforms to bind inputs on.`);
                }
                const key = `${name}Map`;
                if (!uniforms[key]) uniforms[key] = {value: null};
                uniforms[key].value = tex?.threejs ?? null;
            }
        }
    }

    /**
     * Hides this pass's `hide` models' views and the views `viewFilter` rejects (in this pass's own scene view), and
     * returns the Three.js objects it changed, so `render` can restore exactly those. Views that were already hidden
     * are left alone, so restoring never shows something the scene hid itself. Hiding a view also hides its children
     * (Three.js `visible` applies to the whole subtree).
     */
    protected _applyViewHiding(): THREE.Object3D[] {
        const changed: THREE.Object3D[] = [];
        const sceneView = this.sceneView;
        if (!sceneView || this.scene !== undefined) return changed;
        if (this.hide.length === 0 && !this.viewFilter) return changed;
        const hideObject = (obj?: THREE.Object3D) => {
            if (obj && obj.visible) {
                obj.visible = false;
                changed.push(obj);
            }
        };
        for (const model of this.hide) {
            for (const view of sceneView.getViewListForModel(model)) {
                hideObject((view as any).threejs);
            }
        }
        if (this.viewFilter) {
            for (const view of sceneView.getNodeViews()) {
                if (!this.viewFilter(view, this)) hideObject(view.threejs);
            }
        }
        return changed;
    }

    /**
     * Draws this pass. Does nothing if `visible` is false. In order:
     * 1. `beforeRender(controller)` (the hook).
     * 2. Binds `inputs` on `inputMaterial`.
     * 3. Switches to the pass's target through `controller.setCurrentRenderTarget` (so `currentRenderTarget` stays
     *    accurate). For an offscreen pass, the viewport and a matching scissor rectangle are set on the target itself,
     *    in the target's pixels (Three.js applies them when the target is bound). For an on-canvas pass, the canvas
     *    is bound first and then the viewport and scissor are set in canvas pixels. The scissor rectangle matters
     *    whenever more than one pass draws into the same canvas/target: `WebGLRenderer.clear()` clears the whole
     *    framebuffer otherwise (see `AGLContext.clearBuffers`).
     * 4. Clears per this pass's flags.
     * 5. Hides views per `hide`/`viewFilter`, draws, and restores them (in a `finally`, so an exception can't leave
     *    views hidden).
     * 6. `afterRender(controller)` (the hook, then `autoSwap`).
     *
     * Does not restore the viewport, scissor, or render target afterward; `AGLSceneController.renderPasses()` switches
     * back to the canvas and resets the viewport and scissor test once, after the whole list.
     */
    render(context: AGLContext, controller: AGLSceneController): void {
        if (!this.visible) return;
        this.beforeRender(controller);
        this.bindInputs();
        const target = this.writeTarget;
        if (target && target.target) {
            const t = target.target;
            const [x, y, w, h] = this.pixelViewport([t.width, t.height]);
            t.viewport.set(x, y, w, h);
            t.scissor.set(x, y, w, h);
            t.scissorTest = true;
            controller.setCurrentRenderTarget(target);
        } else {
            controller.setCurrentRenderTarget(null);
            const shape = context.getShape();
            const [x, y, w, h] = this.pixelViewport([shape.x, shape.y]);
            context.setViewport(x, y, w, h);
            context.setScissor(x, y, w, h);
            context.setScissorTest(true);
        }
        context.clearBuffers(this.clearColor, this.clearDepth);
        const scene = this.getThreeJSScene();
        const camera = this.getThreeJSCamera(controller);
        const hidden = this._applyViewHiding();
        try {
            // Several Three.js windows can draw the same shader materials; make this window's lights the ones used.
            RewireSharedLightUniforms(context.renderer, scene);
            context.renderer.render(scene, camera);
        } finally {
            for (const obj of hidden) obj.visible = true;
        }
        this.afterRender(controller);
    }
}

/**
 * Returns the topmost pass under `event`'s cursor that is `visible`, `interactive`, and drawn to the canvas, or
 * `undefined` if there is none. Offscreen passes (with a `renderTarget`) are skipped: they draw into a texture, not
 * into the canvas region under the cursor. Passes draw in list order, so the last entry is on top; this checks them in reverse.
 *
 * A pass with `interactive: false` is skipped even when the cursor is over it, so the pass under it can receive the
 * event. An interactive pass stops the search as soon as the cursor is inside its viewport, whether or not the
 * cursor is over any of its content (finding content under the cursor is `getNodeViewAtCursor`'s job).
 * `AGLSceneController.getPassAtCursor` wraps this function.
 */
export function findPassAtCursor(passes: ARenderPass[], event: AInteractionEvent): ARenderPass | undefined {
    for (let i = passes.length - 1; i >= 0; i--) {
        const pass = passes[i];
        if (!pass.visible || !pass.interactive || pass.isOffscreen) continue;
        if (pass.localNDCCursor(event) !== null) return pass;
    }
    return undefined;
}
