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
import {TerrainAndPlayerSceneModel} from "./TerrainAndPlayerSceneModel";

/**
 * # Terrain and player: the scene controller
 *
 * Registers the views for the terrain and characters, and sets up two interaction modes: **Walk** (the shared
 * `ExampleWalkInteractionMode`, which steers the player and keeps the camera behind it) and the built-in **Debug**
 * camera. Switch between them with the InteractionMode menu in the control panel.
 */
export class TerrainAndPlayerSceneController extends ASceneController3D {
    get model(): TerrainAndPlayerSceneModel {
        return this._model as TerrainAndPlayerSceneModel;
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

    /** `super.initInteractions()` adds Debug; then add Walk and start in it. */
    initInteractions(): void {
        super.initInteractions();
        this.defineInteractionMode(ExampleWalkInteractionMode.MODE_NAME, new ExampleWalkInteractionMode(this));
        this.setCurrentInteractionMode(ExampleWalkInteractionMode.MODE_NAME);
    }
}
