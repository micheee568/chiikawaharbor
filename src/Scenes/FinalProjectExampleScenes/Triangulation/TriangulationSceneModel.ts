import {AppState, NodeTransform3D, V3} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {TriangulatedSquareModel} from "./nodes";

/** Names of this scene's control-panel entries. */
export const TriangulationControls = {
    Resample: "Resample",
};

/** The width of the square. */
const SQUARE_SIZE = 4;
/** How many random points go inside the square. */
const POINT_COUNT = 100;

/**
 * # Triangulation: the scene model
 *
 * One node: a square on the ground (the xy plane) with 100 random points inside it, triangulated with the `cdt2d`
 * package and drawn as a wireframe. The **Resample** button picks new points.
 */
export class TriangulationSceneModel extends ASceneModel3D {
    /** The triangulated square. */
    square!: TriangulatedSquareModel;

    /**
     * Adds the Resample button. The button's callback runs only when it is pressed, after `initScene` has created the
     * square.
     */
    initAppState(appState: AppState): void {
        appState.addButton(TriangulationControls.Resample, () => this.square.resample());
    }

    /** Only the engine's basic shaders are needed (`rgba` is one of them). */
    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
    }

    /** A perspective camera above and in front of the square, looking down at its middle. */
    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -4.5, 3.5), V3(0, 0, 0), V3(0, 0, 1)));
    }

    /**
     * Creates the square. Its `rgba` material ignores lights, so unlike most scenes this one adds none.
     */
    initScene(): void {
        this.square = TriangulatedSquareModel.CreateSquare(SQUARE_SIZE, POINT_COUNT);
        this.addNode(this.square);
    }

    /**
     * Runs once per frame. The square doesn't move, but node `timeUpdate`s are only called from here, so a node you add
     * with per-frame behavior needs its call here.
     */
    timeUpdate(t: number): void {
        this.square.timeUpdate(t);
    }
}
