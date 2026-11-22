import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {StarterSceneModel} from "./StarterSceneModel";
import {StarterCubeModel, StarterCubeView} from "./nodes";

/**
 * # The scene controller
 *
 * The controller does three things:
 * 1. says which view class draws each kind of model (`initModelViewSpecs`),
 * 2. sets up how the scene looks before anything is drawn (`initScene`: background, skybox),
 * 3. turns keyboard and mouse input into calls on the scene model (`initInteractions`).
 *
 * The frame loop comes from the base class: every frame the engine steps the scene model (`timeUpdate`), then the
 * controller renders.
 */
export class StarterSceneController extends ASceneController3D {
    /** The scene model, typed as this scene's class. */
    get model(): StarterSceneModel {
        return this._model as StarterSceneModel;
    }

    /**
     * Pairs each model class with the view class that draws it. When a model of one of these classes is added to the
     * scene, the controller creates a view of the matching class for it. Every model class you write needs its own
     * entry, even a subclass of one that already has one.
     */
    initModelViewSpecs(): void {
        super.initModelViewSpecs(); // keeps the built-in specs (meshes, lights, cameras, ...)
        this.addModelViewSpec(StarterCubeModel, StarterCubeView);
    }

    /**
     * Sets up the background. Call `super.initScene()` first: it sets the background to black and sets up the
     * interaction modes. `initSkyBoxCubeMap()` with no arguments loads the default star-field skybox; pass a path to
     * use your own six cube-map images.
     */
    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    /**
     * Sets up interaction modes. The base class adds the **Debug** mode and makes it current: drag to orbit the
     * camera, scroll to zoom, W/A/S/D and R/F to fly, Shift+P to print the camera pose. Define your own modes here
     * with `defineInteractionMode(name, mode)` (see the InteractionModes example scene).
     */
    initInteractions(): void {
        super.initInteractions();
    }
}
