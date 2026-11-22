import {ATriangleMeshView} from "../../../anigraph";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {TriangulatedSquareModel} from "./nodes";
import {TriangulationSceneModel} from "./TriangulationSceneModel";

/**
 * # Triangulation: the scene controller
 *
 * Registers the square's view and keeps the base class's **Debug** camera mode, which is how you look around the
 * triangulation: drag to orbit, scroll to zoom, W/A/S/D and R/F to fly, Shift+P to print the camera pose.
 */
export class TriangulationSceneController extends ASceneController3D {
    /** The scene model, typed as this scene's class. */
    get model(): TriangulationSceneModel {
        return this._model as TriangulationSceneModel;
    }

    /**
     * `TriangulatedSquareModel` is a mesh, so the engine's `ATriangleMeshView` can draw it. It still needs its own entry:
     * the built-in entry for `AMeshModel3D` doesn't cover subclasses.
     */
    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(TriangulatedSquareModel, ATriangleMeshView);
    }

    /** `super.initScene()` sets the black background and sets up the interaction modes (`initInteractions`). */
    async initScene(): Promise<void> {
        await super.initScene();
    }

    /**
     * The base class adds the Debug mode and makes it the current mode, so the Debug camera is on from the start.
     * Nothing else is needed for this scene.
     */
    initInteractions(): void {
        super.initInteractions();
    }
}
