import {RenderToTextureSceneModel} from "./RenderToTextureSceneModel";
import {RenderToTextureSceneController} from "./RenderToTextureSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const RenderToTexture = {
    SceneModelClass: RenderToTextureSceneModel,
    SceneControllerClass: RenderToTextureSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Render to Texture",
        summary: "A second camera (the small white box) films the scene, and the screen at the back shows its picture. The camera draws into a texture first, then the main camera draws the scene, screen included, on the canvas.",
        features: [
            "A render target: a texture you can draw into, with a fixed size and a depth texture",
            "A render pass that draws the scene through a second camera into that target, before the main pass",
            "`hide`: leaving the screen and the camera's body out of that pass only",
            "`beforeRender`: a hook that aims the camera just before its pass draws",
            "An unlit shader that shows the texture on a quad using its texture coordinates",
            "The render-target debug view (Show Target), including the depth texture",
        ],
        controls: [
            "CameraAngle moves the second camera around the scene; FollowBot makes it aim at the walking bot",
            "ShowUVs shows the screen's texture coordinates instead of the picture",
            "Show Target: pick \"tv\" or \"tv (depth)\" (raise Show Target Exposure if the depth looks too dark)",
            "Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly",
        ],
    },
};
export default RenderToTexture;
