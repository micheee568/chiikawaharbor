import {ADragInteraction, AInteractionEvent, AKeyboardInteraction, ALabel} from "../../../../anigraph";
import {ASceneInteractionMode} from "../../../../anigraph/scene/interactionmodes/ASceneInteractionMode";
import type {InteractionModesSceneController} from "../InteractionModesSceneController";
import {GroundPointAtCursor} from "../../common";

/**
 * # Drag mode: a mode written as a subclass
 *
 * Instead of passing callbacks to `createNewInteractionMode` (see the Place mode in the controller), you can write a
 * mode as a subclass of `ASceneInteractionMode` and define its callbacks as methods. Methods with the callback names
 * (`onDragStart`, `onWheelMove`, ...) are connected automatically.
 *
 * - **Drag a bot** across the ground. `onDragStart` fires on the press, before anyone knows whether it will be a
 *   click or a drag, so `onDragMove` waits until the cursor has moved past the "click slop" (a few pixels).
 * - **Scroll the wheel** to turn the bot you last dragged.
 * - Keys 1-4 switch modes.
 *
 * Every class you write needs an `@ALabel`, including interaction modes.
 */
@ALabel("fpexamples.interactionmodes.DragMode")
export class DragMode extends ASceneInteractionMode {
    static MODE_NAME = "Drag";

    constructor(owner?: InteractionModesSceneController) {
        super(DragMode.MODE_NAME, owner);
    }

    get owner(): InteractionModesSceneController {
        return this._owner as InteractionModesSceneController;
    }

    onDragStart(event: AInteractionEvent, interaction: ADragInteraction): void {
        // Picking: the node under the cursor (Three.js casts a ray through the views). The scene model decides
        // whether it's something that can be dragged.
        const picked = this.owner.getNodeModelAtCursor(event);
        const ground = GroundPointAtCursor(this.camera.PV, event.ndcCursor, 0);
        this.owner.model.beginDrag(picked, ground);
    }

    onDragMove(event: AInteractionEvent, interaction: ADragInteraction): void {
        if (!interaction.exceededClickSlop) return;
        const ground = GroundPointAtCursor(this.camera.PV, event.ndcCursor, 0);
        // `undefined` when the cursor points above the horizon: just skip this move.
        if (ground) this.owner.model.dragTo(ground);
    }

    onDragEnd(event: AInteractionEvent, interaction: ADragInteraction): void {
        this.owner.model.endDrag();
    }

    onWheelMove(event: AInteractionEvent): void {
        // `wheelDelta` is in pixels in every browser (raw `deltaY` units vary).
        this.owner.model.turnSelectedBot((event.wheelDelta.y || event.wheelDelta.x) * 0.005);
    }

    onKeyDown(event: AInteractionEvent, interaction: AKeyboardInteraction): void {
        this.owner.handleModeKey(event);
    }
}
