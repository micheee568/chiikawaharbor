import {ALabel} from "../../base";
import {ATwoJSContext} from "./ATwoJSContext";
import {ARenderWindow} from "./ARenderWindow";
import type {ASceneController} from "../../scene";

/**
 * Render window for Two.js-backed 2D scenes.
 *
 * Owns the {@link ATwoJSContext} (which wraps the `Two` instance). The container `<div>` is set
 * by `setContainer`, called from `ATwoJSContextComponent`'s `useEffect` after
 * the React component mounts.
 *
 * **Per frame** (driven by the app state's frame loop, `AFrameLoop`, after every scene model has stepped):
 * 1. The loop calls `render()`.
 * 2. If the controller is initialized and ready, call
 *    `controller.onAnimationFrameCallback(context)`. (It no longer steps the model: the frame loop's model phase
 *    already did.) Model changes reach the Two.js groups
 *    through the views' listeners (transform edits call `updateTransform()`,
 *    other state changes call `update()`).
 * 3. Call `context.two.update()` to flush all pending Two.js scene changes to
 *    the SVG/canvas DOM.
 *
 * `two.update()` is called here — NOT inside `onAnimationFrameCallback` —
 * to guarantee exactly one flush per frame regardless of what the callback does.
 *
 * **Window resize**: the constructor registers a `resize` listener (via
 * `ARenderWindow._registerResizeListener`) that calls `controller.onWindowResize`,
 * which resizes the context and notifies the scene model via `model.onContextResize`.
 *
 * `isRendering`, the context/controller/container getters, `aspect`, and
 * `startRendering`/`stopRendering` are inherited from {@link ARenderWindow}.
 */
@ALabel("ATwoJSRenderWindow")
export class ATwoJSRenderWindow extends ARenderWindow {
    /**
     * @param sceneController Controller to drive each frame.
     * @param context         Optional pre-built context; a default `ATwoJSContext`
     *                        (SVG renderer, 800×600) is created if omitted.
     */
    constructor(sceneController: ASceneController, context?: ATwoJSContext) {
        super();
        this.render = this.render.bind(this);
        this._context = context ?? new ATwoJSContext();
        this._sceneController = sceneController;
        sceneController.setRenderWindow(this);
        this._registerResizeListener();
    }

    /** `context` typed as an {@link ATwoJSContext}, for access to Two.js-specific members like `two`. */
    get twoContext(): ATwoJSContext {
        return this._context as ATwoJSContext;
    }

    /**
     * Attaches the Two.js DOM element to a container `<div>`.
     * Removes it from the previous container first (if any), then appends it
     * and resizes the Two.js canvas to match the container's current pixel
     * dimensions.
     *
     * Called by `ATwoJSContextComponent` from its `useEffect`, once the React `ref` is live.
     */
    setContainer(container: HTMLElement): void {
        if (this._container) {
            this._container.removeChild(this._context.domElement);
        }
        this._container = container;
        this.twoContext.two.appendTo(container);
        this._context.setSize(container.clientWidth, container.clientHeight);
        this._registerActiveWindowListeners(container);
        // Camera conventions other than PIXELS depend on the canvas size, which just changed from the context's
        // default (800x600), so re-apply the camera to the drawing.
        (this._sceneController as any).syncSceneViewsToCamera?.();
    }

    /**
     * Draws one frame (the app state's frame loop calls this once per frame; it doesn't schedule another): if the
     * controller is ready, runs the frame callback and flushes Two.js.
     */
    render(): void {
        if (this.isRendering) {
            if (this._sceneController.isInitialized && this._sceneController.isReadyToRender) {
                this._sceneController.onAnimationFrameCallback(this._context);
                this.twoContext.two.update();
            }
        }
    }
}
