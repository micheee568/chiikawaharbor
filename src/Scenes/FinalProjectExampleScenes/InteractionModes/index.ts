import {InteractionModesSceneModel} from "./InteractionModesSceneModel";
import {InteractionModesSceneController} from "./InteractionModesSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const InteractionModes = {
    SceneModelClass: InteractionModesSceneModel,
    SceneControllerClass: InteractionModesSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Interaction Modes",
        summary: "A paved square with a player and some bots, and four interaction modes to switch between. Only the current mode receives input.",
        features: [
            "A mode made from an object of callbacks (`createNewInteractionMode`): Place",
            "Modes written as subclasses: Drag (picking with `getNodeModelAtCursor`, click vs. drag, the wheel) and Look (pointer lock)",
            "Reusing and extending a shared mode: Walk",
            "Held keys polled every frame with `getKeyDownState()`, scaled by the time step",
            "Finding the ground point under the cursor, and mode lifecycle callbacks (`beforeActivate`, `beforeDeactivate`)",
            "Modes only translate input; the scene model decides what it means",
        ],
        controls: [
            "1 Place: click to place a bot where the ring is",
            "2 Drag: drag a bot; scroll to turn the last one dragged",
            "3 Walk: W/S walk, A/D turn",
            "4 Look: click to lock the pointer, move the mouse to look, W/A/S/D and E/Q to move, Esc to release",
        ],
    },
};
export default InteractionModes;
