import {AInteractionEvent, ALabel} from "../../../anigraph";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {ADebugInteractionMode} from "../../../anigraph/starter";
import {ExampleTerrainModel, ExampleTerrainView, GroundPointAtCursor} from "../common";
import {SaveAndLoadSceneModel} from "./SaveAndLoadSceneModel";
import {LevelBotModel, LevelPieceModel, LevelPieceView, LevelWallModel} from "./nodes";

/**
 * The Debug camera controls, plus: **click the ground to place a piece there**. (A drag that orbits the camera
 * doesn't count as a click.)
 */
@ALabel("fpexamples.saveandload.PlaceMode")
export class PlaceMode extends ADebugInteractionMode {
    get owner(): SaveAndLoadSceneController {
        return this._owner as SaveAndLoadSceneController;
    }

    onClick(event: AInteractionEvent): void {
        // The point on the ground (z = 0) under the cursor, if the cursor is over the ground.
        const p = GroundPointAtCursor(this.camera.PV, event.ndcCursor, 0);
        if (p && this.owner.model.ground.containsPoint(p.xy)) {
            this.owner.model.placeAt(p);
        }
    }
}

/**
 * # Save and load: the scene controller
 *
 * Nothing here is about saving: loaded pieces are ordinary models, and the model→view specs below give them views
 * exactly as they do for pieces you place by clicking.
 */
export class SaveAndLoadSceneController extends ASceneController3D {
    get model(): SaveAndLoadSceneModel {
        return this._model as SaveAndLoadSceneModel;
    }

    /** Every piece class gets a spec (a spec matches the exact class); one view draws them all. */
    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(LevelPieceModel, LevelPieceView);
        this.addModelViewSpec(LevelBotModel, LevelPieceView);
        this.addModelViewSpec(LevelWallModel, LevelPieceView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    initInteractions(): void {
        super.initInteractions();
        this.defineInteractionMode("Place", new PlaceMode(this));
        this.setCurrentInteractionMode("Place");
    }
}
