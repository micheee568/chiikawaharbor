import {AppStateEnums} from "../../../anigraph";
import type {AppClassesSpec} from "../../../anigraph";
import {MultiWindowSceneModel} from "./MultiWindowSceneModel";
import {MainWindowController} from "./MainWindowController";
import {MapWindowController} from "./MapWindowController";

/**
 * The scene's classes. `MainApp.tsx` imports this as `AppClasses`. `RenderWindows` asks for two windows that share
 * one scene model, each with its own controller. The first must be the main window, and `SceneControllerClass` is its
 * controller. `layout` places each window in a 12-column grid (`colSpan`) with a width/height ratio (`aspect`).
 */
const MultiWindow: AppClassesSpec = {
    SceneModelClass: MultiWindowSceneModel,
    SceneControllerClass: MainWindowController,
    ComponentClass: undefined,
    RenderWindows: [
        {
            name: AppStateEnums.MAIN_RENDER_WINDOW,
            SceneControllerClass: MainWindowController,
            title: "Walk (main window)",
            layout: {colSpan: 8, aspect: 1},
        },
        {
            name: "mapWindow",
            SceneControllerClass: MapWindowController,
            title: "Map",
            layout: {colSpan: 4, aspect: 1},
        },
    ],
    /** Shown above the render windows (not in full-window mode). */
    Description: {
        title: "Multiple Windows",
        summary: "Two render windows on one scene: walk the player in the big window, and the small window shows a map of the whole terrain from straight above, with a white \"you are here\" square over the player that only the map draws.",
        features: [
            "`RenderWindows` in `index.ts`: two windows, each with its own controller and layout, sharing one scene model",
            "A second camera for the second window (`setCameraModel` and the controller's `getCameraKey`)",
            "A model graph only one window shows (`registerModelGraphs`)",
            "View specs per window, and interaction modes shared by name across windows",
        ],
        controls: [
            "W/A/S/D or the arrow keys to walk (with the pointer over the big window: keys go to the window under the pointer)",
            "InteractionMode → Debug to fly the big window's camera instead",
        ],
    },
};
export default MultiWindow;
