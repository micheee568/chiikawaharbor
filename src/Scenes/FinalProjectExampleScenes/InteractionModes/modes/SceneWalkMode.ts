import {AInteractionEvent, AKeyboardInteraction, ALabel} from "../../../../anigraph";
import {ExampleWalkInteractionMode} from "../../common";
import type {InteractionModesSceneController} from "../InteractionModesSceneController";

/**
 * The shared Walk mode (`../common/interactionmodes`), extended so keys 1-4 switch modes from it too. Subclassing
 * keeps everything the parent does; this only adds `onKeyDown`.
 */
@ALabel("fpexamples.interactionmodes.SceneWalkMode")
export class SceneWalkMode extends ExampleWalkInteractionMode {
    get owner(): InteractionModesSceneController {
        return this._owner as InteractionModesSceneController;
    }

    onKeyDown(event: AInteractionEvent, interaction: AKeyboardInteraction): void {
        this.owner.handleModeKey(event);
    }
}
