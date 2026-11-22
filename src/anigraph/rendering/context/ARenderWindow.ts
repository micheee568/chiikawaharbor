import {AObject, AObjectState} from "../../base";
import {ARenderContext} from "./ARenderContext";
import type {ASceneController} from "../../scene/ASceneController";
import type {ACallbackSwitch} from "../../base/aevents/ACallbackSwitch";
// Import from the module itself, not the appstate barrel: AppState.ts imports the render-window subclasses, so going
// through the barrel would load them before this base class is defined.
import {CheckAAppState} from "../../appstate/AAppState";

/**
 * Takes keyboard focus away from a form control (a `<select>`, `<input>`, `<textarea>`, `<button>`, or an editable
 * element) outside `container`, by blurring it. Render windows call it on `pointerdown`.
 *
 * Why: keys reach a scene by hover, not by DOM focus, so a control-panel widget can keep focus after the user goes
 * back to a window. A focused `<select>` (a dropdown) then changes its selection when the user types a letter (the
 * browser's type-to-select), so pressing a scene key like `w` or `l` would also change, say, the BRDF dropdown.
 * Clicking a window releases that focus, as clicking anywhere else on a page normally would. Blurring a text field
 * commits its value, as it does when the user clicks away.
 * @param container the window's container; a control inside it keeps its focus
 * @returns whether something was blurred
 */
export function ReleaseFocusedControl(container: HTMLElement): boolean {
    if (typeof document === "undefined") return false;
    const active = document.activeElement as HTMLElement | null;
    if (!active || active === document.body || container.contains(active)) return false;
    const isControl = /^(SELECT|INPUT|TEXTAREA|BUTTON)$/.test(active.tagName) || active.isContentEditable;
    if (!isControl || typeof active.blur !== "function") return false;
    active.blur();
    return true;
}

/**
 * Backend-independent base for a render window: the object that owns a render context and a DOM container, and draws
 * a scene controller's frames. The app state owns the only `requestAnimationFrame` loop (see `AFrameLoop`);
 * `startRendering()` registers this window with it, and the loop calls `render()` once per frame. Subclasses ({@link AGLRenderWindow} for Three.js,
 * {@link ATwoJSRenderWindow} for Two.js) implement `render()` (the per-frame work, e.g. frame capture on
 * Three.js, `two.update()` on Two.js) and `setContainer()` (attaching the backend's DOM element).
 */
export abstract class ARenderWindow extends AObject {
    // `@AObjectState` fields cannot take an inline initializer (Object.defineProperty on the prototype at
    // decoration time would be shadowed by a Babel-compiled own-property assignment) -- set in the constructor
    // instead, matching every other `@AObjectState` field in this codebase.
    @AObjectState isRendering!: boolean;
    protected _context!: ARenderContext;
    protected _sceneController!: ASceneController;
    protected _container!: HTMLElement;

    constructor() {
        super();
        this.isRendering = false;
    }

    /** The render context this window draws with. */
    get context(): ARenderContext {
        return this._context;
    }

    /** The scene controller this window drives each frame. */
    get sceneController(): ASceneController {
        return this._sceneController;
    }

    /** The DOM element the backend's drawing surface is attached to (unset until `setContainer`). */
    get container(): HTMLElement {
        return this._container;
    }

    /** The container's aspect ratio, or `1` if no container has been set yet. */
    get aspect(): number {
        if (!this._container) return 1;
        return this._container.clientWidth / this._container.clientHeight;
    }

    /**
     * Attaches the backend's DOM element to `container` (removing it from any previous container first) and resizes
     * the backend's context to match.
     */
    abstract setContainer(container: HTMLElement): void;

    /**
     * Draws exactly one frame, and does not schedule another: if `isRendering` and the controller is initialized and
     * ready, it calls `sceneController.onAnimationFrameCallback(context)`, then does the backend's per-frame work
     * (frame capture on Three.js, `two.update()` on Two.js). The app state's frame loop calls it once per frame,
     * after every scene model has stepped (see `startRendering`).
     */
    abstract render(): void;

    /** This window's registration with the app state's frame loop, while it is rendering. */
    protected _frameLoopRegistration?: ACallbackSwitch;

    /**
     * Stops drawing this window: unregisters it from the app state's frame loop (the loop stops when no window is
     * left). Called when the window's React host unmounts.
     */
    stopRendering(): void {
        this.isRendering = false;
        this._frameLoopRegistration?.deactivate();
        this._frameLoopRegistration = undefined;
    }

    /**
     * Starts drawing this window: registers `render()` with the app state's frame loop, which calls it once per frame
     * after the model phase (see {@link AFrameLoop}). Windows are drawn in the order they started rendering. No-op if
     * already rendering. Without an app state (e.g. in a unit test) it only sets `isRendering` and warns, since there
     * is no loop to join. A window that never starts (for example, its container never mounts) never draws.
     */
    startRendering(): void {
        if (this.isRendering) return;
        this.isRendering = true;
        const appState = CheckAAppState();
        if (appState === undefined) {
            console.warn("ARenderWindow.startRendering: no app state, so there is no frame loop to join.");
            return;
        }
        const self = this;
        this._frameLoopRegistration = appState.registerRenderUpdate(this, () => self.render());
    }

    /** The container that currently has this window's active-window listeners (see `_registerActiveWindowListeners`). */
    protected _activeWindowListenerContainer?: HTMLElement;

    /**
     * Makes this the app state's active window (the one key presses go to) when the pointer enters its container or
     * is pressed in it: hover, not DOM focus, so clicking the control panel doesn't take keys away from the scene.
     * Each backend's `setContainer` calls this; it registers listeners once per container.
     */
    protected _registerActiveWindowListeners(container: HTMLElement): void {
        if (this._activeWindowListenerContainer === container) return;
        this._activeWindowListenerContainer = container;
        const self = this;
        const activate = () => {
            const appState = CheckAAppState() as any;
            const name = self.sceneController?.windowName;
            if (appState?.setActiveRenderWindow && name !== undefined) {
                appState.setActiveRenderWindow(name);
            }
        };
        container.addEventListener("pointerenter", activate);
        container.addEventListener("pointerdown", activate);
        container.addEventListener("pointerdown", () => ReleaseFocusedControl(container));
    }

    /**
     * Registers a `window` resize listener that calls `sceneController.onWindowResize`. Each subclass constructor
     * calls this once, after `_sceneController` is set.
     */
    protected _registerResizeListener(): void {
        const self = this;
        window.addEventListener("resize", () => {
            self.sceneController.onWindowResize(self);
        });
    }
}
