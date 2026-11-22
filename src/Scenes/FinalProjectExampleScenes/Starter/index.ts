import {StarterSceneModel} from "./StarterSceneModel";
import {StarterSceneController} from "./StarterSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const Starter = {
    SceneModelClass: StarterSceneModel,
    SceneControllerClass: StarterSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Starter",
        summary: "The blank project to copy when you start your own scene: a spinning, textured cube in front of a star-field skybox. It shows every piece of a 3D scene once, with nothing else in the way.",
        features: [
            "A scene model (`initAppState` → `PreloadAssets` → `initCamera` → `initScene`, then `timeUpdate` every frame) and a scene controller",
            "One custom node: a model (`StarterCubeModel`) and its view (`StarterCubeView`), paired in `initModelViewSpecs`",
            "Control-panel sliders: one read every frame, one subscribed to (an `@AObjectState` that rebuilds the geometry)",
            "Loading a shader and a texture; a light that follows the camera (`addViewLight`); a skybox",
            "The built-in Debug camera mode",
        ],
        controls: [
            "Drag to orbit the camera; scroll to zoom; W/A/S/D and R/F to fly; Shift+P prints the camera pose",
            "CubeSpinSpeed and CubeSize in the control panel",
        ],
    },
};
export default Starter;
