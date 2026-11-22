import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {
    ExampleBotModel,
    ExampleBotView,
    ExamplePlayerModel,
    ExamplePlayerView,
    ExampleTerrainModel,
    ExampleTerrainView,
    ExampleWalkInteractionMode,
} from "../common";
import {MultiWindowSceneModel} from "./MultiWindowSceneModel";

/**
 * # MultiWindow: the main window's controller
 *
 * Like a single-window scene's controller: it shows the main graph through the main camera, and has the Walk and
 * Debug interaction modes. It doesn't register the map-only graph, so the marker isn't drawn here.
 */
export class MainWindowController extends ASceneController3D {
    get model(): MultiWindowSceneModel {
        return this._model as MultiWindowSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExamplePlayerModel, ExamplePlayerView);
        this.addModelViewSpec(ExampleBotModel, ExampleBotView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    initInteractions(): void {
        super.initInteractions();
        this.defineInteractionMode(ExampleWalkInteractionMode.MODE_NAME, new ExampleWalkInteractionMode(this));
        this.setCurrentInteractionMode(ExampleWalkInteractionMode.MODE_NAME);
    }
}
