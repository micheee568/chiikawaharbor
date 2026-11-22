import {TwoViewsSceneModel} from "./TwoViewsSceneModel";
import {TwoViewsSceneController} from "./TwoViewsSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const TwoViews = {
    SceneModelClass: TwoViewsSceneModel,
    SceneControllerClass: TwoViewsSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Two Views",
        summary: "One scene drawn twice, side by side: on the left through the camera you move, on the right as a map seen from straight above, where the bots are drawn as flat tiles and the ring of spheres is left out.",
        features: [
            "Two render passes, each with its own camera and its own half of the canvas (`viewport`)",
            "A second scene view of the same model graph, with its own model→view specs (bots drawn by a different view class)",
            "`viewFilter`: leaving some views out of one pass only",
            "Choosing the main pass (`setMainRenderPass`) when you build the pass list yourself",
            "Keeping each camera's aspect ratio right when the canvas is resized",
        ],
        controls: [
            "ShowSpheresOnMap: turn the view filter off, and the spheres appear on the map too",
            "Drag to orbit the left camera, scroll to zoom, W/A/S/D/R/F to fly",
        ],
    },
};
export default TwoViews;
