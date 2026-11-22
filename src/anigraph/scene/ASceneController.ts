import * as THREE from "three";
import {AController} from "../base/amvc/AController";
import {
    AModelInterface, AObjectState,
    AView,
    HasModelViewMap,
    SceneControllerInterface
} from "../base";
import type {HasInteractionModeCallbacks, AInteractionEvent} from "../interaction";
import {AInteractionMode, BasicInteractionModes} from "../interaction";
import {ADefaultSceneInteractionMode} from "./interactionmodes/ADefaultSceneInteractionMode";
import {CheckAAppState} from "../appstate/AAppState";
import {ASceneInteractionMode} from "./interactionmodes/ASceneInteractionMode";
import type {ASceneInteractionModeOptions} from "./interactionmodes/ASceneInteractionMode";
import {AModelGraph} from "./AModelGraph";
import {ClassInterface} from "../basictypes";
import {ARenderContext, ARenderWindow} from "../rendering";
import {ASceneModel, SCENE_MODEL_CONSTANTS} from "./ASceneModel";
import {ASceneView} from "./ASceneView";
import {ACameraView, CameraModelInterface} from "./camera";
import {ANodeModel} from "./nodeModel";
import {ANodeView} from "./nodeView";
import {AModelViewClassMap, AMVClassSpecDetails} from "../base/amvc/AModelViewClassSpec";
import {Mutex} from "async-mutex";
import {Color} from "../math";

// Re-exported for backwards compatibility; the enum now lives with the base
// scene view so that ASceneView does not need to import the controller.
export {SceneControllerSubscriptions} from "./ASceneView";

/** Which rendering backend a scene controller uses. */
export enum ContextType {
    THREEJS = 'THREEJS',
    TWOJS = 'TWOJS',
}

/**
 * One hit: the node view that was hit, and a depth number whose meaning is
 * backend-specific (see `getNodeViewAtCursor`). Ordered front-to-back.
 */
export type HitList = [ANodeView, number][];

/** Something that holds a Three.js render target (or `null` for the canvas). */
export interface RenderTargetInterface {
    target: THREE.WebGLRenderTarget | null
}


/**
 * Base class for scene controllers, shared by the Three.js ({@link AGLSceneController}) and Two.js
 * ({@link ATwoJSSceneController}) backends.
 *
 * A scene controller connects a scene model ({@link ASceneModel}) to a render window. It creates one scene view per
 * model graph, maps model classes to view classes (`initModelViewSpecs`), runs the per-frame callback, and owns the
 * scene's interaction modes. It also provides picking (`getNodeViewAtCursor`, `getNodeModelAtCursor`) and cursor to
 * world conversion (`getWorldCoordinatesOfCursorEvent`).
 *
 * Initialization (`confirmInitialized`): the model initializes first, then `initSceneViews()`,
 * `initModelViewSpecs()`, and `initRendering()` run, and finally the controller's clock starts.
 */
export abstract class ASceneController extends AController implements HasModelViewMap, SceneControllerInterface {
    /**
     * The name of the main render window. It must equal `AppStateEnums.MAIN_RENDER_WINDOW` (defined in
     * `appstate/AppState.ts`, which this module can't import without a cycle); a test checks that they match.
     */
    static readonly MAIN_WINDOW_NAME = "mainWindow";

    /**
     * The name of the render window this controller draws into, as registered in `AppState.renderWindows`. Set by
     * `AppState.createRenderWindow`/`createTwoRenderWindow` right after the controller is constructed, before
     * anything else touches it. Defaults to the main window's name, so a controller made outside AppState (e.g. in a
     * test) behaves like the main window's controller. Error messages and window-specific behavior use it.
     */
    windowName: string = ASceneController.MAIN_WINDOW_NAME;

    /** True if this controller draws into the app's main render window (see `windowName`). */
    get isMainWindow(): boolean {
        return this.windowName === ASceneController.MAIN_WINDOW_NAME;
    }

    @AObjectState protected readyToRender: boolean;
    @AObjectState protected _isInitialized!: boolean;
    private _clearColor!: Color;
    _renderWindow!: ARenderWindow;
    protected _model!: ASceneModel;
    protected _initMutex: Mutex;
    protected _tabIndex: number = 0;

    // ── Abstract interface — each backend implements ──────────────────────────
    /** Which rendering backend this controller uses. */
    abstract get contextType(): ContextType;
    /** The scene view for the main model graph. */
    abstract get mainSceneView(): ASceneView;
    /** Same as `mainSceneView`. */
    abstract get view(): ASceneView;
    /** Returns the scene view with the given name (the main one if omitted). Throws if there is none. */
    abstract getSceneView(name?: string): ASceneView;
    /** Creates a scene view named `name` that shows `modelGraph`. */
    abstract createSceneView(name: string, modelGraph: AModelGraph): ASceneView;
    /** Calls `f` on every scene view. */
    abstract mapOverSceneViews(f: (view: ASceneView) => void): void;
    /** Subscribes every scene view to its model graph, creating views for nodes already in it. */
    abstract initViewSubscriptions(): void;
    /** Backend-specific rendering setup. Runs during `confirmInitialized`, after `initModelViewSpecs`. */
    abstract initRendering(): Promise<void>;
    /**
     * Registers `viewClass` as the view to create for node models of class `modelClass` (specs match the exact class).
     * With no view class, `modelClass` maps to this controller's group view (`getGroupViewClass`): its nodes show
     * nothing but still carry their transforms to their children. A node whose class has no spec at all makes its scene
     * view throw when it is added.
     *
     * The spec goes to every scene view this controller has, unless `sceneViewName` names one (which can also be done
     * with `getSceneView(name).addModelViewSpec(...)`, since each scene view has its own class map). Call it from
     * `initModelViewSpecs`, which runs after the scene views exist and before they subscribe to their graphs.
     */
    addModelViewSpec(
        modelClass: ClassInterface<ANodeModel>,
        viewClass?: ClassInterface<ANodeView>,
        details?: AMVClassSpecDetails,
        sceneViewName?: string
    ): void {
        const resolvedViewClass = viewClass ?? this.getGroupViewClass(modelClass);
        if (sceneViewName !== undefined) {
            this.getSceneView(sceneViewName).addModelViewSpec(modelClass, resolvedViewClass, details);
            return;
        }
        this.mapOverSceneViews(v => v.addModelViewSpec(modelClass, resolvedViewClass, details));
    }
    /** Registers this scene's model class to view class mappings (call `addModelViewSpec` here). */
    abstract initModelViewSpecs(): void;
    /** Called by the render window once per animation frame. */
    abstract onAnimationFrameCallback(context: ARenderContext): void;
    /** Sets up this scene's interaction modes. Called from `initScene`. */
    abstract initInteractions(): void;

    /**
     * Hit-test `event`'s cursor position against pickable node views and return
     * the resulting hits, front-to-back, as a `HitList`.
     *
     * Each candidate hit **bubbles up** past any ancestor that disqualifies it
     * (non-pickable on both backends; also invisible on Two.js, where visibility
     * isn't free -- see the Two.js implementation) to the nearest ancestor node
     * view that *is* pickable, and reports a hit on that ancestor. A pickable
     * parent group therefore "catches" clicks landing on its own non-pickable
     * children, rather than letting them pass through to whatever is behind the
     * whole group. Only if no ancestor up to the scene root qualifies does that
     * candidate contribute nothing, and the search continues to farther
     * candidates. Bubbled hits are deduped, so a node reached via more than one
     * underlying candidate (multiple registered graphics, or multiple
     * non-pickable children bubbling to the same parent) appears once.
     *
     * @param firstPickOnly When true (default), stop as soon as one hit
     * qualifies, so the returned list has at most one entry. When false,
     * collect every distinct qualifying ancestor, front-to-back.
     *
     * The depth number in each tuple is a `THREE.Raycaster` intersection
     * distance on Three.js (a real, comparable world-space value) and a
     * front-to-back index into `document.elementsFromPoint`'s result on Two.js
     * (an order, not a metric distance -- Two.js has no z-depth to report).
     *
     * Three.js: THREE.Raycaster against the scene graph. Two.js: DOM hit-testing
     * via document.elementsFromPoint, resolved back to a view.
     */
    abstract getNodeViewAtCursor(event: AInteractionEvent, firstPickOnly?: boolean): HitList;

    // ── Basic getters ─────────────────────────────────────────────────────────
    /** True once `confirmInitialized` has finished setting up views and rendering. */
    get isInitialized() { return this._isInitialized; }
    /** The color the canvas is cleared to. Change it with `setClearColor`. */
    get clearColor() { return this._clearColor; }
    get tabIndex() { return this._tabIndex; }
    /** Mutex that keeps controller initialization from running twice at once. */
    get initMutex() { return this._initMutex; }
    /** True once `initRendering` has finished. */
    get isReadyToRender(): boolean { return this.readyToRender; }
    /** The render window this controller draws into. */
    get renderWindow(): ARenderWindow { return this._renderWindow; }
    /** The render window's rendering context. */
    get context(): ARenderContext { return this._renderWindow.context; }
    /** Returns this controller. */
    get sceneController() { return this; }
    /** The rendering context's DOM element. */
    get eventTarget(): HTMLElement { return this.context.domElement; }
    /** The scene model this controller shows. */
    get model(): ASceneModel { return this._model as ASceneModel; }
    /** The scene model's `modelMap` (every model in its main model graph). */
    get modelMap() { return this.model.modelMap; }

    /**
     * Convenience wrapper over `getNodeViewAtCursor`: always asks for just the
     * frontmost qualifying hit and unwraps it to a single model. Callers who
     * want the full `HitList`, or all hits via `firstPickOnly = false`, call
     * `getNodeViewAtCursor` directly.
     */
    getNodeModelAtCursor(event: AInteractionEvent): ANodeModel | undefined {
        return this.getNodeViewAtCursor(event, true)[0]?.[0].model;
    }

    /**
     * Returns `event`'s cursor as a world-space point, computed with this window's camera
     * (`this.cameraModel.ndcToWorld`), or `undefined` if the event has no cursor position. This accounts for the
     * camera's pan and zoom, so use it rather than scaling `event.ndcCursor` yourself.
     *
     * A multi-pass Three.js scene that wants a specific pass's camera should use
     * {@link ARenderPass.worldPointAtCursor} instead.
     */
    getWorldCoordinatesOfCursorEvent(event: AInteractionEvent) {
        if (event.ndcCursor) {
            return this.cameraModel.ndcToWorld(event.ndcCursor);
        } else {
            return undefined;
        }
    }

    /** Names of the model graphs this controller has registered with (see `registerModelGraphs`), in order. */
    protected _registeredModelGraphNames: string[] = [];

    /** The names of the model graphs this controller shows (one scene view each). */
    get registeredModelGraphNames(): string[] {
        return [...this._registeredModelGraphNames];
    }

    /**
     * Says which of the scene model's graphs this controller shows, by calling `registerModelGraph(name)` for each.
     * The default registers the main graph only. Override it to show others too, e.g.
     * `super.registerModelGraphs(); this.registerModelGraph("PLAN_OVERLAY");`. Graphs a controller doesn't register
     * (such as the `CAMERAS` graph) are invisible to it. Every controller must register the main graph, since
     * `mainSceneView`, `view` and the model-view-map delegation assume it.
     */
    registerModelGraphs(): void {
        this.registerModelGraph(SCENE_MODEL_CONSTANTS.MAIN_MODEL_GRAPH_KEY);
    }

    /**
     * Shows the scene model's graph `name` in this window: creates its scene view (with the backend-specific
     * `createSceneView`), named after the graph. Throws if the model has no such graph or it is already registered.
     */
    registerModelGraph(name: string): ASceneView {
        const modelGraph = this.model.getModelGraph(name);
        if (modelGraph === undefined) {
            throw new Error(`Window "${this.windowName}": can't register model graph "${name}": the scene model has no `
                + `such graph (graphs: ${Object.keys(this.model.modelGraphs).join(", ")}). Create it with createModelGraph.`);
        }
        if (this._registeredModelGraphNames.includes(name)) {
            throw new Error(`Window "${this.windowName}": model graph "${name}" is already registered.`);
        }
        this._registeredModelGraphNames.push(name);
        return this.createSceneView(name, modelGraph);
    }

    /**
     * Creates this controller's scene views: calls `registerModelGraphs()`, then checks that the main graph was
     * registered (throwing a clear error if not). Runs during `confirmInitialized`, before `initModelViewSpecs`.
     */
    initSceneViews(): void {
        this.registerModelGraphs();
        if (!this._registeredModelGraphNames.includes(SCENE_MODEL_CONSTANTS.MAIN_MODEL_GRAPH_KEY)) {
            throw new Error(`Window "${this.windowName}": registerModelGraphs() must register the main model graph `
                + `("${SCENE_MODEL_CONSTANTS.MAIN_MODEL_GRAPH_KEY}"); call super.registerModelGraphs() in your override.`);
        }
    }

    /**
     * The "group view" class for `modelClass`: an invisible node view that carries the node's transform and hosts its
     * children. `addModelViewSpec(Model)` with no view class maps `Model` to it, which is how a window says "show
     * nothing for this class" (a missing spec throws instead). Backends implement it; subclasses can override it.
     */
    abstract getGroupViewClass(modelClass: ClassInterface<ANodeModel>): ClassInterface<ANodeView>;

    // ── Camera ─────────────────────────────────────────────────────────────────
    // Kept here so ASceneInteractionMode (typed to ASceneController) can access them.
    /**
     * The view for the scene's camera model. Only meaningful for backends that
     * create camera views (Three.js); Two.js scenes register no camera view,
     * so do not use this in backend-agnostic code — use `cameraModel` instead.
     */
    get cameraView(): ACameraView {
        return this.mainSceneView.getViewListForModel(this.cameraModel)[0] as ACameraView;
    }

    /**
     * The key, in the scene model's camera dictionary, of the camera this controller renders with (see
     * `cameraModel`). Defaults to the main camera, `SCENE_MODEL_CONSTANTS.MAIN_CAMERA_KEY` ("MAIN"). Override it to
     * give this window its own camera, e.g. a plan window that pans and zooms without moving the 3D camera; register
     * that camera on the model with `model.setCameraModel(key, camera)`.
     */
    getCameraKey(): string {
        return SCENE_MODEL_CONSTANTS.MAIN_CAMERA_KEY;
    }

    /**
     * This window's camera: the scene model's camera under `getCameraKey()` (the main camera unless overridden).
     * Does not depend on a camera view existing, so it is safe for all backends (and for interaction modes, which
     * access the camera through this getter). Resizing this window resizes this camera only.
     *
     * Before the scene model has finished initializing (the cameras are created during `initCamera`/`initScene`)
     * it is `undefined` if the camera doesn't exist yet, as the main camera always was; a window resize can ask that
     * early. After initialization, a missing non-main camera throws, since that is a setup error.
     */
    get cameraModel(): CameraModelInterface & ANodeModel {
        const key = this.getCameraKey();
        if (key === SCENE_MODEL_CONSTANTS.MAIN_CAMERA_KEY) {
            return this.model.cameraModel;
        }
        if (!this.model.isInitialized && !this.model.hasCameraModel(key)) {
            return undefined as unknown as CameraModelInterface & ANodeModel;
        }
        return this.model.getCameraModel(key);
    }

    // ── HasModelViewMap delegation ────────────────────────────────────────────
    // These forward to the main scene view (`view`) or the scene model.
    classMap: AModelViewClassMap;

    get viewMap() { return this.view.viewMap; }
    hasView(view: AView) { return this.view.hasView(view); }
    addView(view: ANodeView) { this.view.addView(view); }
    removeView(view: AView) { this.view.removeView(view); }
    disposeViews() { this.view.disposeViews(); }
    getViewListForModel(model: AModelInterface) { return this.view.getViewListForModel(model); }
    hasModel(model: AModelInterface) { return this.model.hasModel(model); }

    /** Always throws. Scene views create node views now (see `ASceneView.addModelViewSpec`). */
    createViewForNodeModel(nodeModel: ANodeModel, ...args: any[]): ANodeView {
        throw new Error("This should not be called anymore.");
    }

    // ── Lifecycle ─────────────────────────────────────────────────────────────
    constructor(model: ASceneModel) {
        super();
        this._clearColor = new Color(0.0, 0.0, 0.0);
        this._initMutex = new Mutex();
        this._isInitialized = false;
        this.readyToRender = false;
        this.classMap = new AModelViewClassMap();
        if (model) {
            this.setModel(model);
        }
    }

    /** Sets the render window this controller draws into, and clears any existing interaction modes. */
    setRenderWindow(renderWindow: ARenderWindow) {
        this._renderWindow = renderWindow;
        this.clearAllInteractionModes();
    }

    // ── Keyboard input and global interaction modes ──────────────────────────
    /**
     * This controller's private keyboard event target. The app state owns the only `keydown`/`keyup` listeners on the
     * document and re-dispatches each key press (a copy of the event) into the target of the window it is meant for:
     * the window under the pointer, plus any window whose current mode has `receivesGlobalKeys`. Interaction modes
     * bind their keyboard interactions here (see `ASceneInteractionMode.keyboardTarget`).
     */
    readonly keyboardEventTarget: EventTarget = new EventTarget();

    /**
     * Activates this controller's mode `name` (its default mode if omitted) here only, without telling the app state
     * or the other windows. The app state calls this when the global interaction mode changes.
     */
    _silentSetCurrentInteractionMode(name?: string) {
        super.setCurrentInteractionMode(name);
    }

    /**
     * Switches interaction modes. Interaction modes are global and named in the app state: `name` is activated in every
     * window that defines it, and every other window falls back to its default mode (`AppState.setActiveInteractionMode`).
     * With one window this is the same as switching that window's mode.
     *
     * With no name (or the default mode's name), this resets just this window to its default mode, which is what
     * controllers do at the start of `initInteractions`. Without an app state (e.g. in a unit test) it switches this
     * controller only.
     */
    setCurrentInteractionMode(name?: string) {
        const appState = CheckAAppState() as any;
        if (name === undefined || name === BasicInteractionModes.default || !appState?.setActiveInteractionMode) {
            this._silentSetCurrentInteractionMode(name);
            return;
        }
        appState.setActiveInteractionMode(name);
    }

    /**
     * Defines the mode `name` on this controller (as `AController.defineInteractionMode`) and registers the name with
     * the app state's global interaction modes. If the app's current global mode is `name` and this window is resting
     * in its default mode (e.g. it initialized after the global mode was chosen), it switches to the new mode.
     */
    defineInteractionMode(name: string, mode?: AInteractionMode) {
        super.defineInteractionMode(name, mode);
        if (name === BasicInteractionModes.default) return;
        const appState = CheckAAppState() as any;
        appState?.registerInteractionModeName?.(name, this);
        if (appState?.activeInteractionModeName === name
            && this.currentInteractionModeName === BasicInteractionModes.default) {
            this._silentSetCurrentInteractionMode(name);
        }
    }

    /** Removes the mode `name` and unregisters the name from the app state for this controller. */
    clearInteractionMode(name: string) {
        super.clearInteractionMode(name);
        (CheckAAppState() as any)?.unregisterInteractionModeName?.(name, this);
    }

    /** Removes every interaction mode (starting over with a fresh mode map) and unregisters this controller's names. */
    clearAllInteractionModes() {
        super.clearAllInteractionModes();
        (CheckAAppState() as any)?.unregisterAllInteractionModeNames?.(this);
    }

    /**
     * Creates this window's default interaction mode, the mode named `"default"` that the window falls back to when
     * the global interaction mode is one it doesn't define. The default receives input and does nothing (see
     * {@link ADefaultSceneInteractionMode}); override this to give the window useful fallback behavior (e.g. a 3D
     * window that can still orbit). It is hidden from the mode dropdown.
     */
    createDefaultInteractionMode(): AInteractionMode {
        return new ADefaultSceneInteractionMode(this);
    }

    /**
     * Replaces the empty placeholder default mode (which every mode map starts with) with `createDefaultInteractionMode()`.
     * Called from `initScene`, just before `initInteractions`: the render window's container exists by then, which the
     * mode's interactions need, and `setRenderWindow` (which recreates the mode map) has already run.
     */
    protected _installDefaultInteractionMode() {
        this._interactions.replaceMode(BasicInteractionModes.default, this.createDefaultInteractionMode());
    }

    /**
     * Creates a new {@link ASceneInteractionMode} with the given callbacks and registers it under `name`. Throws if a
     * mode with that name already exists. Works on both backends; activate it with `setCurrentInteractionMode(name)`.
     * @param name the mode's name
     * @param interactionCallbacks the callbacks the mode handles (`onClick`, `onDragStart`, `onMiddleDragMove`, ...)
     * @param options optional input settings (`dragButtons`, `clickSlopPixels`, `suppressClickAfterDrag`); see
     * {@link ASceneInteractionModeOptions}
     */
    createNewInteractionMode(
        name: string,
        interactionCallbacks?: HasInteractionModeCallbacks,
        options?: ASceneInteractionModeOptions
    ) {
        if (this._interactions.modes[name]) {
            throw new Error(`Tried to create interaction mode "${name}", but mode with this name is already defined!`)
        }
        let newInteractionMode = new ASceneInteractionMode(name, this, interactionCallbacks, options);
        this.defineInteractionMode(name, newInteractionMode);
    }

    /** Sets the color the canvas is cleared to, and clears the canvas with it. */
    setClearColor(color: Color) {
        this._clearColor = color;
        this.context.setClearColor(this.clearColor);
        this.context.clear();
    }

    /**
     * Clears the canvas to `clearColor`, installs the window's default interaction mode (`createDefaultInteractionMode`),
     * and calls `initInteractions()`. Runs from `initRendering`.
     */
    async initScene() {
        this.context.setClearColor(this.clearColor);
        this.context.clear();
        this._installDefaultInteractionMode();
        this.initInteractions();
    }

    /** Hook that backends call just before `initScene()` during `initRendering`. Does nothing by default. */
    _beforeInitScene(...args: any[]) {}

    /**
     * Resizes the rendering context to the render window's container and tells the scene model about the new size,
     * passing this controller so the model resizes this window's camera (`cameraModel`) and no other.
     */
    onWindowResize(renderWindow?: ARenderWindow): void {
        if (renderWindow && renderWindow.container !== undefined) {
            this.context.setSize(renderWindow.container.clientWidth, renderWindow.container.clientHeight);
            this.model.onContextResize(this.context, this);
        }
    }

    /**
     * Initializes the controller: waits for the scene model's `confirmInitialized()` (which includes an async
     * `initScene`), then runs `initSceneViews()`, `initModelViewSpecs()`, and `initRendering()`, sets
     * `isInitialized`, and starts the clock. The returned promise resolves when all of that has finished.
     */
    async confirmInitialized(): Promise<void> {
        const self = this;
        await self.model.confirmInitialized();
        await self.initMutex.runExclusive(async () => {
            self.initSceneViews();
            self.initModelViewSpecs();
            await self.initRendering();
            self._isInitialized = true;
            self._clock.play();
        });
    }

    /** Sets the scene model. If a different model was already set, this controller's subscriptions and views are released first. */
    setModel(model: ASceneModel) {
        if (this._model && this._model !== model) {
            this._unSetModel();
        }
        this._model = model;
    }

    protected _unSetModel() {
        this.clearSubscriptions();
        this.view.release();
    }
}
