import {AInteractionEvent, AKeyboardInteraction, ALabel} from "../../../anigraph";
import {ADebugInteractionMode} from "../../../anigraph/starter";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {ExampleBotView, ExampleTerrainModel, ExampleTerrainView} from "../common";
import {SpinningBotModel} from "./nodes";
import {TimedActionsAndSoundSceneModel} from "./TimedActionsAndSoundSceneModel";

/**
 * The Debug camera controls, plus: **click a bot** to spin it, and press **N** to slide the bots along the row.
 * The mode only forwards input to the scene model. (Not Space or the arrow keys: the browser uses those to scroll the
 * page, so on a page taller than the window they would also move the canvas.)
 */
@ALabel("fpexamples.timedactions.SpinAndSlideMode")
export class SpinAndSlideMode extends ADebugInteractionMode {
    get owner(): TimedActionsAndSoundSceneController {
        return this._owner as TimedActionsAndSoundSceneController;
    }

    onClick(event: AInteractionEvent): void {
        // Picking: the node model under the cursor, if any.
        this.owner.model.spinIfBot(this.owner.getNodeModelAtCursor(event));
    }

    onKeyDown(event: AInteractionEvent, interaction: AKeyboardInteraction): void {
        if (event.key === "n" || event.key === "N") {
            this.owner.model.slide();
            return;
        }
        // Keep the Debug mode's own keys (W/A/S/D/R/F to fly).
        super.onKeyDown(event, interaction);
    }
}

/** # TimedActionsAndSound: the scene controller. Registers the views and the Spin and slide mode (click to spin, N to slide). */
export class TimedActionsAndSoundSceneController extends ASceneController3D {
    get model(): TimedActionsAndSoundSceneModel {
        return this._model as TimedActionsAndSoundSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(SpinningBotModel, ExampleBotView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    initInteractions(): void {
        super.initInteractions();
        this.defineInteractionMode("Spin and slide", new SpinAndSlideMode(this));
        this.setCurrentInteractionMode("Spin and slide");
    }
}
