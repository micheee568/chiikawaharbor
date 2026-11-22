import {ASceneView, MissingViewSpecMessage} from "../../scene/ASceneView";
import {AView} from "../../base/amvc/AView";
import {ASceneController} from "../../scene/ASceneController";
import {ANodeModel} from "../../scene/nodeModel/ANodeModel";
import {ClassInterface} from "../../basictypes";
import {ATwoJSNodeView} from "./ATwoJSNodeView";
import {ANodeView} from "../../scene";
import type {CameraModelInterface} from "../../scene/camera";
import {ACameraModel2D} from "../../scene/camera/ACameraModel2D";
import {ACameraModel3D} from "../../scene/camera/ACameraModel3D";
import {AGroupNodeModel2D, AGroupNodeModel3D, ANodeModel3D} from "../../scene/nodeModel";
import {ATwoJSGroupNodeView} from "./ATwoJSGroupNodeView";
import {ATwoJSProjectedGroupNodeView} from "./ATwoJSProjectedGroupNodeView";
import {Two, TwoGroup} from "./TwoJSImport";
import {V2, Vec2} from "../../math/linalg";
import type {AInteractionEvent} from "../../interaction";

/**
 * The Two.js group view for a model class: the projecting `ATwoJSProjectedGroupNodeView` for 3D models
 * (`ANodeModel3D` subclasses), so a 3D parent passes its top-down transform to its children, and `ATwoJSGroupNodeView`
 * for 2D models. `ATwoJSSceneController.getGroupViewClass` uses it.
 */
export function TwoJSGroupViewClassFor(modelClass: ClassInterface<ANodeModel>): ClassInterface<ANodeView> {
    const is3D = modelClass === (ANodeModel3D as any) || modelClass.prototype instanceof ANodeModel3D;
    return is3D ? ATwoJSProjectedGroupNodeView : ATwoJSGroupNodeView;
}

/** Handle for this view's camera-change subscription (see `_initCameraSync`), so `release()` can unsubscribe it. */
const CAMERA_SYNC_SUBSCRIPTION_HANDLE = "ATwoJSSceneView_cameraSync";

/**
 * Two.js counterpart to {@link AGLSceneView}; both extend {@link ASceneView}.
 *
 * Manages a flat `TwoGroup` that is attached directly to the Two.js scene.
 * When a model node is added to the model graph, `onModelNodeAdded` creates
 * the appropriate `ATwoJSNodeView` (looked up from the `classMap`) and
 * attaches its group either to a parent view's group or to the root
 * `_twoGroup`.
 *
 * **Camera.** `_initCameraSync` applies the controller's camera (`controller.cameraModel`, picked by its
 * `getCameraKey()`; the main camera by default) to `_twoGroup` and keeps them in sync whenever the camera changes.
 * The camera defines the mapping from world coordinates to canvas pixels through its `twoJSConvention`
 * ({@link TwoJSConvention}); this view applies it once, to the root group, so node views never convert coordinates.
 *
 * - `PIXELS` (the default for every Two.js scene's camera): `translation = -position * zoom`, `scale = zoom`. Here
 *   `position` (the translation of the camera transform) is a direct pixel offset and `camera.camera.zoom` a direct
 *   scale factor. Two.js scenes store positions in raw canvas pixels (top-left origin, y down), so a camera at
 *   position (0, 0) with zoom 1 leaves the scene unchanged. Gotchas: zoom pivots on the world point at the camera's
 *   `position`, which is drawn at the canvas's top-left corner (not its center or the cursor), so zooming makes
 *   content slide toward the bottom-right. `PanZoomController2D` with `pixelSpace: true` computes its pan deltas to
 *   match this mapping.
 * - `WORLD_Y_UP` / `WORLD_Y_DOWN`: centered origin, scaled by the camera's orthographic extent (and y-flipped for
 *   `WORLD_Y_UP`). These depend on the canvas size, so the view re-syncs on resize (a resize updates the camera's
 *   projection, which fires the camera-change listener) and when the window's container is attached. Under the
 *   y-flip, text graphics are counter-flipped (`yFlipped`).
 *
 * Camera rotation is ignored. Use `cursorToWorld(event)` to turn a cursor position into world coordinates.
 */
export class ATwoJSSceneView extends ASceneView {
    // viewMap, classMap and defaultViewClass are inherited from ASceneView.
    protected _controller!: ASceneController;
    protected _twoGroup: TwoGroup;

    /** The scene controller that owns this view. */
    get controller(): ASceneController { return this._controller; }
    /** The scene model. */
    get model() { return this.controller.model; }
    /** The scene model's uid. */
    get modelID(): string { return this.model.uid; }
    /** The root Two.js group; node views without a parent view attach here. The camera transform is applied to it. */
    get twoGroup(): TwoGroup { return this._twoGroup; }

    /**
     * @param controller Scene controller that owns this view.
     * @param twoGroup Root group to use; a new `Two.Group` is created if omitted.
     */
    constructor(controller: ASceneController, twoGroup?: TwoGroup) {
        super();
        this._controller = controller;
        this._twoGroup = twoGroup ?? new Two.Group();
        this.onModelNodeAdded = this.onModelNodeAdded.bind(this);
        this.onModelNodeRemoved = this.onModelNodeRemoved.bind(this);
        this.initModelViewSpecs();
        this._initCameraSync();
    }

    /**
     * Registers the built-in model class to view class mappings, mirroring `AGLSceneView`'s defaults, so that the
     * classes every scene has don't need specs of their own: cameras and group nodes map to group views (2D models to
     * `ATwoJSGroupNodeView`, 3D models to the projecting `ATwoJSProjectedGroupNodeView`). The camera gets a group view
     * because this scene view applies the camera to the whole drawing itself. Called from the constructor; a
     * controller's `addModelViewSpec` can override any of these (e.g. to draw a 3D camera).
     */
    initModelViewSpecs(): void {
        this.addModelViewSpec(ACameraModel2D, ATwoJSGroupNodeView);
        this.addModelViewSpec(ACameraModel3D, ATwoJSProjectedGroupNodeView);
        this.addModelViewSpec(AGroupNodeModel2D, ATwoJSGroupNodeView);
        this.addModelViewSpec(AGroupNodeModel3D, ATwoJSProjectedGroupNodeView);
    }

    /**
     * The camera this view's drawing follows: its controller's camera (`controller.cameraModel`, chosen by the
     * controller's `getCameraKey()`), not necessarily the scene's main camera. `undefined` if there is none yet.
     */
    get cameraModel(): (CameraModelInterface & ANodeModel) | undefined {
        return this.controller.cameraModel;
    }

    /** Set once this view has warned that its camera is a perspective camera (see `_cameraIsUsable`). */
    protected _warnedPerspectiveCamera: boolean = false;

    /**
     * True if `camera` can drive a Two.js drawing. A perspective camera cannot (Two.js draws in 2D), so for one this
     * warns once and returns false; the drawing is then left untransformed.
     */
    protected _cameraIsUsable(camera: CameraModelInterface & ANodeModel): boolean {
        // Compare with `CAMERA_PROJECTION_TYPES.PERSPECTIVE`'s string value: importing ACamera here would create an import cycle.
        if ((camera.camera.projectionType as string) === "PERSPECTIVE") {
            if (!this._warnedPerspectiveCamera) {
                this._warnedPerspectiveCamera = true;
                console.warn(`ATwoJSSceneView: window "${this.controller.windowName}" was given a perspective camera, `
                    + `which a Two.js drawing can't use. Give its controller an orthographic camera (ACameraModel2D) `
                    + `with getCameraKey(); the drawing is left untransformed.`);
            }
            return false;
        }
        return true;
    }

    /** Applies the controller's current camera to `_twoGroup` and subscribes to keep them in sync on every camera
     * change. Does nothing if there is no camera yet. */
    protected _initCameraSync(): void {
        const camera = this.cameraModel;
        if (!camera) return;
        this._syncTwoGroupToCamera();
        this.subscribe(
            camera.addCameraChangeListener(() => this._syncTwoGroupToCamera()),
            CAMERA_SYNC_SUBSCRIPTION_HANDLE
        );
    }

    /**
     * The canvas size in pixels, from the controller's render context. Falls back to Two.js's default 800x600 if the
     * controller has no context yet (or none at all, as in unit tests); `PIXELS` doesn't use the size.
     */
    protected _canvasSize(): Vec2 {
        try {
            const shape = (this.controller as any).context?.getShape?.();
            if (shape && shape.x > 0 && shape.y > 0) return V2(shape.x, shape.y);
        } catch (e) {
            // No render window yet.
        }
        return V2(800, 600);
    }

    /** The controller's camera as a 2D camera, or `undefined` if there is none or it can't drive a Two.js drawing. */
    protected _usableCamera2D(): ACameraModel2D | undefined {
        const camera = this.cameraModel;
        if (!camera || !this._cameraIsUsable(camera)) return undefined;
        return camera as unknown as ACameraModel2D;
    }

    /** True while the root group flips y (the camera uses `TwoJSConvention.WORLD_Y_UP`); text is counter-flipped then. */
    protected _yFlipped: boolean = false;
    /** Whether this view's drawing is y-flipped (`WORLD_Y_UP`). Text graphics counter-flip so they stay readable. */
    get yFlipped(): boolean { return this._yFlipped; }

    /**
     * Applies the controller's camera to `_twoGroup`: sets its translation and (possibly non-uniform) scale from
     * `camera.getTwoJSRootTransform(width, height)` for the current canvas size (see {@link TwoJSConvention}). Does
     * nothing if there is no camera, or if it is a perspective camera. Called on every camera change (which includes
     * canvas resizes, since resizing updates the camera's projection), and by the controller when the window's
     * container is attached. Also counter-flips text when the y-flip state changes.
     */
    _syncTwoGroupToCamera(): void {
        const camera = this._usableCamera2D();
        if (!camera) return;
        const size = this._canvasSize();
        const t = camera.getTwoJSRootTransform(size.x, size.y);
        // A uniform scale stays a plain number, as before conventions existed; a y-flip needs a Two.Vector.
        if (t.scale.x === t.scale.y) {
            this._twoGroup.scale = t.scale.x;
        } else {
            this._twoGroup.scale = new Two.Vector(t.scale.x, t.scale.y);
        }
        this._twoGroup.translation.set(t.translation.x, t.translation.y);
        const flipped = t.scale.y < 0;
        if (flipped !== this._yFlipped) {
            this._yFlipped = flipped;
            this._applyYFlipToTextGraphics();
        }
    }

    /** Counter-flips (or un-flips) the text graphics of every node view in this scene view to match `yFlipped`. */
    protected _applyYFlipToTextGraphics(): void {
        for (const modelID in this.viewMap) {
            for (const view of this._getViewListForModelID(modelID)) {
                (view as ATwoJSNodeView).applyYFlipToGraphics?.(this._yFlipped);
            }
        }
    }

    /**
     * Returns `event`'s cursor as a world point, using `event.cursorPosition` (pixels relative to this window's
     * element) and the controller's camera's `pixelToWorld` for its Two.js convention. Under `PIXELS` with the default
     * camera this is just the cursor position. `undefined` if the event has no cursor position or there is no usable
     * camera.
     */
    cursorToWorld(event: AInteractionEvent): Vec2 | undefined {
        const px = event.cursorPosition;
        const camera = this._usableCamera2D();
        if (!px || !camera) return undefined;
        const size = this._canvasSize();
        return camera.pixelToWorld(px, size.x, size.y);
    }

    /**
     * Creates a view for `nodeModel`, sets its controller, and calls `setModel`.
     * Uses `viewClass` if given, otherwise the class registered for the model in
     * the class map, otherwise `defaultViewClass`. Throws if none of these is
     * available.
     */
    createViewForNodeModel(nodeModel: ANodeModel, viewClass?: ClassInterface<ANodeView>): ANodeView {
        if (viewClass === undefined) {
            const spec = this.classMap.getSpecForModel(nodeModel);
            if (spec !== undefined) {
                viewClass = spec.viewClass;
            } else if (this.defaultViewClass) {
                viewClass = this.defaultViewClass;
            }
        }
        if (viewClass !== undefined) {
            const view = new viewClass();
            view.setController(this.controller);
            view.setModel(nodeModel);
            return view;
        }
        throw new Error(`Unsure how to create Two.js view for ${nodeModel.constructor.name}`);
    }

    /** Removes the view's group from the Two.js hierarchy and forgets the view, without disposing it. */
    removeView(view: AView): void {
        const nv = view as ATwoJSNodeView;
        nv.twoGroup?.parent?.remove(nv.twoGroup);
        delete this.viewMap[nv.modelID][nv.uid];
    }

    /** Removes the view's group from the Two.js hierarchy, disposes the view, and forgets it. */
    releaseView(view: AView): void {
        const nv = view as ATwoJSNodeView;
        nv.twoGroup?.parent?.remove(nv.twoGroup);
        nv.dispose();
        delete this.viewMap[nv.modelID][nv.uid];
    }

    /**
     * Called when a model node is added to the model graph.
     * Creates a view if the model has none and attaches its Two.js group to the
     * correct parent in the scene hierarchy.
     *
     * A model with no view class (no spec in the class map and no default view
     * class) **throws**, naming the class and the window: otherwise the node,
     * and every child added under it, would never be shown. To show nothing for
     * a class, register it with no view class
     * (`controller.addModelViewSpec(ModelClass)`), which maps it to a group view.
     * Any other error while creating or attaching the view (for example, an
     * exception thrown by the view's `init()` or `update()`) is printed with
     * `console.error`, so it is visible, and the node is skipped.
     */
    onModelNodeAdded(nodeModel: ANodeModel): void {
        const viewList = this.getViewListForModel(nodeModel);
        if (viewList.length < 1) {
            const hasViewClass = this.classMap.getSpecForModel(nodeModel) !== undefined || !!this.defaultViewClass;
            if (!hasViewClass) {
                // Thrown outside the try/catch below, which is only for errors inside a view's own setup.
                throw new Error(MissingViewSpecMessage(nodeModel, this.controller));
            }
            try {
                const newView = this.createViewForNodeModel(nodeModel);
                this.addView(newView);
                const fresh = this.getViewListForModel(nodeModel);
                if (fresh.length > 0) {
                    this._attachViewToParent(fresh[0], nodeModel);
                }
            } catch (e) {
                console.error(`ATwoJSSceneView: failed to create a view for ${nodeModel.constructor.name}:`, e);
            }
        } else {
            this._attachViewToParent(viewList[0], nodeModel);
        }
    }

    /** Attaches a node view's Two.js group to this scene view's root group. */
    protected addNodeViewToRoot(view: ANodeView): void {
        this._twoGroup.add((view as ATwoJSNodeView).twoGroup);
    }

    /** Detaches the model's views' groups from the Two.js hierarchy (the views are kept). */
    onModelNodeRemoved(nodeModel: ANodeModel): void {
        const views = this.getViewListForModel(nodeModel);
        for (const v of views) {
            const nv = v as ATwoJSNodeView;
            nv.twoGroup?.parent?.remove(nv.twoGroup);
        }
    }

    // addModelViewSpec, hasModel, hasView, addView, getViewListForModel, disposeViews, release() and
    // onModelNodeReleased are inherited from ASceneView.
}
