import {createSceneApp} from "./SceneApp";

/**
 * The normal (single-scene) app. `index.tsx` renders it unless the example gallery is running (see `examplegallery/`).
 * The code that boots the scene lives in `SceneApp.tsx` (`createSceneApp`), so the gallery can share it.
 */

/**
 * Choose which scene runs by leaving exactly one of these `import AppClasses` lines uncommented.
 * The example scenes are in src/Scenes/FinalProjectExampleScenes (see its README.md). Start your own project by copying
 * `Starter` into a folder of your own under src/Scenes, then add an import line for it here.
 */
import AppClasses from "./Scenes/StormHarbor"; // chiikawa final project!
// import AppClasses from "./Scenes/FinalProjectExampleScenes/Starter"; // the blank project to copy: one spinning cube
// import AppClasses from "./Scenes/FinalProjectExampleScenes/NodesAndModels"; // custom nodes, hierarchy, loaded models
// import AppClasses from "./Scenes/FinalProjectExampleScenes/ShadersAndMaterials"; // shader models, uniforms, lights
// import AppClasses from "./Scenes/FinalProjectExampleScenes/TerrainAndPlayer"; // height-map terrain, walking player
// import AppClasses from "./Scenes/FinalProjectExampleScenes/Particles"; // instanced and orbiting particles
// import AppClasses from "./Scenes/FinalProjectExampleScenes/InteractionModes"; // place, drag, walk and look modes
// import AppClasses from "./Scenes/FinalProjectExampleScenes/RenderToTexture"; // a second camera drawn into a texture on a screen
// import AppClasses from "./Scenes/FinalProjectExampleScenes/PostProcessing"; // full-screen passes: a sine warp
// import AppClasses from "./Scenes/FinalProjectExampleScenes/TwoViews"; // two cameras side by side, two scene views
// import AppClasses from "./Scenes/FinalProjectExampleScenes/HUDAndText"; // a pixel-overlay HUD and labels that follow objects
// import AppClasses from "./Scenes/FinalProjectExampleScenes/Transparency"; // blending, depth write/test, sorting, render order
// import AppClasses from "./Scenes/FinalProjectExampleScenes/Triangulation"; // cdt2d triangulation of random points, drawn as a wireframe
// import AppClasses from "./Scenes/FinalProjectExampleScenes/TimedActionsAndSound"; // timed actions, easing curves, sounds
// import AppClasses from "./Scenes/FinalProjectExampleScenes/MultiWindow"; // two render windows on one scene: walk + map
// import AppClasses from "./Scenes/FinalProjectExampleScenes/SaveAndLoad"; // a tiny level editor: save and load a level as JSON

/** Re-exported from `AppConfigs.ts` so existing references to `MainAppConfigs` still work. */
export {MainAppConfigs} from "./AppConfigs";

/** Boots the scene chosen above and gives the component that renders it. */
const MainApp = createSceneApp(AppClasses);
export default MainApp;
