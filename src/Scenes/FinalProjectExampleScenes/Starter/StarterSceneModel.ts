import {AppState, NodeTransform3D, V3} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {StarterCubeModel} from "./nodes";

/**
 * # The scene model
 *
 * The scene model owns everything in the scene: it creates the nodes, passes time on to them, and is the place for
 * logic that involves *several* nodes at once. Logic that concerns a single node goes in that node's model class.
 *
 * The engine calls these in order: `initAppState` → `PreloadAssets` → `initCamera` → `initScene`. After that,
 * `timeUpdate(t)` runs once per frame.
 *
 * Coordinates: **z is up**. The ground, if a scene has one, is the xy plane.
 */
export class StarterSceneModel extends ASceneModel3D {
    /** The example node. Replace it with your own. */
    cube!: StarterCubeModel;

    /**
     * 1st: adds the control-panel controls. Add every control from here: this runs before the control panel is first
     * drawn. Each node class adds its own controls through a static `SetAppState`.
     */
    initAppState(appState: AppState): void {
        StarterCubeModel.SetAppState(appState);
    }

    /** 2nd: loads files (shaders, textures, 3D models). Call `super.PreloadAssets()` first; it loads basic shaders. */
    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await StarterCubeModel.PreloadAssets();
    }

    /** 3rd: creates the camera: a perspective camera with a 60° vertical field of view, looking at the origin. */
    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        // LookAt(where the camera is, what it looks at, which way is up).
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -3, 1.6), V3(0, 0, 0), V3(0, 0, 1)));
    }

    /**
     * 4th: builds the scene. `addNode` adds a top-level node (and its children). Don't call `addChild` on a scene
     * model (it throws); under a node, use `parent.addChild(child)`.
     */
    initScene(): void {
        /**
         * Nothing shows up without a light. `addViewLight` adds a point light that stays at the camera, like a
         * headlamp, so whatever you look at is lit.
         */
        this.addViewLight();

        this.cube = new StarterCubeModel();
        this.addNode(this.cube);
    }

    /**
     * Runs once per frame. Node `timeUpdate`s are *not* called automatically: call each one here.
     * @param t the scene clock's time, in seconds
     */
    timeUpdate(t: number): void {
        this.cube.timeUpdate(t);
    }
}
