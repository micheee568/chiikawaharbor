import {TimedActionsAndSoundSceneModel} from "./TimedActionsAndSoundSceneModel";
import {TimedActionsAndSoundSceneController} from "./TimedActionsAndSoundSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const TimedActionsAndSound = {
    SceneModelClass: TimedActionsAndSoundSceneModel,
    SceneControllerClass: TimedActionsAndSoundSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Timed Actions and Sound",
        summary: "Three bots in a row. Click one and it spins once; press N and they all slide over by one spot. Each action plays a pop.",
        features: [
            "Timed actions: animations that run on the scene's clock for a set time, called with their progress from 0 to 1",
            "Node timed actions (`bot.addTimedAction`) and a scene timed action (`sceneModel.addTimedAction`)",
            "Easing curves with `BezierTween`, including one that overshoots",
            "Handles, so an action doesn't start again while it is still running",
            "Loading and playing sounds with `AudioManager`",
            "Picking: finding the node under a click",
        ],
        controls: [
            "Click a bot to spin it; press N to slide the bots",
            "Tween, SlideDuration and PlaySounds in the control panel",
            "Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly",
        ],
    },
};
export default TimedActionsAndSound;
