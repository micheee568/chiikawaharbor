import {Mat4, NodeTransform3D, V3} from "../math";
import {ACamera} from "../math/camera/ACamera";
import {ACameraModel3D} from "./camera/ACameraModel3D";
import type {ASceneModel} from "./ASceneModel";
import type {AGLSceneView} from "./AGLSceneView";
import type {ARenderPassParams} from "./ARenderPass";
import {ATextTexture} from "../rendering/text/ATextTexture";

/**
 * Helpers for a **pixel overlay**: a model graph drawn through an orthographic camera in which one world unit is one
 * CSS pixel, with the origin at the canvas's bottom-left corner. Things placed in it (labels made with
 * {@link ATextTexture}, sized by `cssWidth × cssHeight`; HUD boxes; markers) land on exact pixel positions and keep
 * their size when the window is resized.
 *
 * Typical setup:
 * ```ts
 * // scene model
 * initCamera() { ...; APixelOverlay.AddToSceneModel(this, "HUD", "HUD_CAMERA", w, h); }
 * onContextResize(context, controller) {   // refit when the window resizes
 *     super.onContextResize(context, controller);
 *     const s = context.getShape();
 *     APixelOverlay.FitCamera(this.getCameraModel("HUD_CAMERA") as ACameraModel3D, s.x, s.y);
 * }
 * // controller
 * registerModelGraphs() { super.registerModelGraphs(); this.hudView = this.registerModelGraph("HUD") as AGLSceneView; }
 * initModelViewSpecs() {
 *     super.initModelViewSpecs();
 *     this.addRenderPass(new ARenderPass(APixelOverlay.PassParams("hud", this.hudView, this.model.getCameraModel("HUD_CAMERA"))));
 * }
 * ```
 *
 * Draw order: the renderer doesn't sort objects (`sortObjects = false`), so within the overlay, things draw in the
 * order they were added; use z (the camera looks down -z from z = 50) or `renderOrder` to layer them.
 */
export class APixelOverlay {
    /** Default near plane. */
    static NEAR = 0.1;
    /** Default far plane. */
    static FAR = 100;
    /** Default camera height above the z = 0 plane. Overlay content should stay within `(z - far, z - near)`. */
    static CAMERA_Z = 50;

    /**
     * Creates an orthographic camera covering `[0, width] × [0, height]` (CSS px, origin bottom-left), placed at
     * z = {@link CAMERA_Z} looking down -z.
     */
    static CreateCamera(width: number, height: number, near: number = APixelOverlay.NEAR, far: number = APixelOverlay.FAR): ACameraModel3D {
        // Built from ACamera directly (ACameraModel3D.CreateOrthographic reads the app state even when near/far are given).
        const camera = new ACameraModel3D(ACamera.CreateOrthographic(0, Math.max(width, 1), 0, Math.max(height, 1), near, far));
        camera.setPose(new NodeTransform3D(V3(0, 0, APixelOverlay.CAMERA_Z)));
        return camera;
    }

    /**
     * Refits an overlay camera to a new canvas size (ignored if either size is not positive), and redraws any text
     * textures whose pixel ratio changed (a resize often comes with one, e.g. moving to another display).
     */
    static FitCamera(camera: ACameraModel3D, width: number, height: number, near: number = APixelOverlay.NEAR, far: number = APixelOverlay.FAR) {
        if (!(width > 0) || !(height > 0)) {
            return;
        }
        camera.camera.setProjection(Mat4.ProjectionOrtho(0, width, 0, height, near, far));
        ATextTexture.RefreshAll();
    }

    /**
     * Creates the model graph `graphName` (if it doesn't exist yet) in `sceneModel`, creates an overlay camera of the
     * given size, adds it to that graph, and registers it as camera `cameraKey`. Call it from `initCamera` (or
     * later). Returns the camera.
     */
    static AddToSceneModel(sceneModel: ASceneModel, graphName: string, cameraKey: string, width: number = 1, height: number = 1): ACameraModel3D {
        const graph = sceneModel.getModelGraph(graphName) ?? sceneModel.createModelGraph(graphName);
        const camera = APixelOverlay.CreateCamera(width, height);
        graph.addChild(camera);
        sceneModel.setCameraModel(cameraKey, camera);
        return camera;
    }

    /**
     * Settings for an `ARenderPass` that draws an overlay graph on top of what earlier passes drew: it keeps their
     * color (`clearColor: false`), clears depth, and is display-only (`interactive: false`, so clicks reach the pass
     * under it). Pass `overrides` to change any of these (e.g. `{clearColor: true, interactive: true}` for a window
     * that is *only* an overlay).
     */
    static PassParams(name: string, sceneView: AGLSceneView, cameraModel: ACameraModel3D, overrides: Partial<ARenderPassParams> = {}): ARenderPassParams {
        return {
            name,
            sceneView,
            cameraModel,
            clearColor: false,
            clearDepth: true,
            interactive: false,
            ...overrides,
        };
    }
}
