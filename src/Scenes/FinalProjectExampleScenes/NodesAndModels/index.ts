import {NodesAndModelsSceneModel} from "./NodesAndModelsSceneModel";
import {NodesAndModelsSceneController} from "./NodesAndModelsSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const NodesAndModels = {
    SceneModelClass: NodesAndModelsSceneModel,
    SceneControllerClass: NodesAndModelsSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Nodes and Models",
        summary: "Four loaded 3D models turning in place at the back, and a chain of cat-face bots in front, each circling the one before it. Click the ground to add more bots.",
        features: [
            "Custom node classes and model→view specs (a subclass needs its own spec, even when it reuses a view)",
            "A hierarchy built with `parent.addChild(child)`: each link's motion is relative to its parent, so motions add up down the chain",
            "Stepping every node, children included, with `getNodeModels()`",
            "Loading models by registered name (`loadModelAsset`: .obj with a texture atlas, .glb, .ply with vertex colors) and by path (`load3DModel`)",
            "Two ways to store a transform: PRSA (`NodeTransform3D`, via `prsa`) and a `Mat4` built as T·R·S",
            "Adding nodes while the scene runs: a click finds the ground point under the cursor",
        ],
        controls: [
            "Click the ground to add a bot",
            "Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly",
            "ChainSpeed speeds up, slows or reverses the chain",
        ],
    },
};
export default NodesAndModels;
