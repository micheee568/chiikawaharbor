import {PostProcessingSceneModel} from "./PostProcessingSceneModel";
import {PostProcessingSceneController} from "./PostProcessingSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const PostProcessing = {
    SceneModelClass: PostProcessingSceneModel,
    SceneControllerClass: PostProcessingSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Post-processing",
        summary: "A grid of bots, drawn into a texture first and then shown through a sine warp that makes vertical edges wavy. The warp can be applied up to three times, and the last pass can turn the image gray.",
        features: [
            "Pointing the main render pass at a render target instead of the canvas",
            "Full-screen passes (`AFullScreenPass`) that redraw an image through a shader, with `inputs` bound every frame",
            "A ping-pong target: two textures used in turn, so an effect can be applied several times",
            "Turning passes on and off (`visible`) from the control panel",
            "Managed render targets that follow the canvas size, in an 8-bit format",
        ],
        controls: [
            "WarpPasses: how many times the warp is applied (0 shows the scene unchanged)",
            "warpAmount and warpWaves: the warp's strength and number of waves; grayscale: the display pass's option",
            "Show Target: pick \"scene\", \"warped.a\" or \"warped.b\" to see the textures",
            "Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly",
        ],
    },
};
export default PostProcessing;
