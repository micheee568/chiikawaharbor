import {HUDAndTextSceneModel} from "./HUDAndTextSceneModel";
import {HUDAndTextSceneController} from "./HUDAndTextSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const HUDAndText = {
    SceneModelClass: HUDAndTextSceneModel,
    SceneControllerClass: HUDAndTextSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "HUD and Text",
        summary: "Three bots walk in circles. Over the picture, a HUD shows a timer, a click counter and a crosshair, and each bot carries a name sign that moves and turns with it.",
        features: [
            "Text in a Three.js scene with `ATextTexture`: a texture the browser draws text into, shown on a quad with its own material",
            "A pixel overlay (`APixelOverlay`): a second model graph drawn over the scene by a second render pass, through a camera where one unit is one pixel",
            "Placing HUD items relative to the canvas size, and keeping them in place when the window is resized",
            "Text in the 3D scene: a name sign attached to each bot as a child node, so it moves and turns with the bot (not a billboard)",
            "A click counter and a timer (not a game score)",
        ],
        controls: [
            "Click the canvas to count clicks (a drag that orbits the camera doesn't count)",
            "ShowLabels and ShowCrosshair in the control panel",
            "Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly: the signs are part of the scene (orbit to see them edge-on), the HUD stays put",
        ],
    },
};
export default HUDAndText;
