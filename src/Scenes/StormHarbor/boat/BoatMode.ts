import {ALabel} from "../../../anigraph";
import type {ASceneController} from "../../../anigraph";
import {ASceneInteractionMode} from "../../../anigraph/scene/interactionmodes/ASceneInteractionMode";
import type {StormHarborSceneModel} from "../StormHarborSceneModel";

const KEYS = {
    forward: ["w", "W", "ArrowUp"],
    back: ["s", "S", "ArrowDown"],
    left: ["a", "A", "ArrowLeft"],
    right: ["d", "D", "ArrowRight"],
};

@ALabel("BoatMode")
export class BoatMode extends ASceneInteractionMode {
    static MODE_NAME = "Boat";

    constructor(owner?: ASceneController, name: string = BoatMode.MODE_NAME) {
        super(name, owner);
    }

    get stormModel(): StormHarborSceneModel {
        return this.owner.model as unknown as StormHarborSceneModel;
    }

    afterActivate(...args: any[]): void {
        super.afterActivate(...args);
        this.stormModel.chaseCameraActive = true;
    }

    beforeDeactivate(...args: any[]): void {
        super.beforeDeactivate(...args);
        this.stormModel.setBoatInput(0, 0);
        this.stormModel.chaseCameraActive = false;
    }

    timeUpdate(t: number, ...args: any[]): void {
        super.timeUpdate(t, ...args);
        const down = this.getKeyDownState();
        // 1 if any key in the list is held
        const held = (keys: string[]) => keys.some(k => down[k]) ? 1 : 0;
        const throttle = held(KEYS.forward) - held(KEYS.back);
        // a is left and counts as positive
        const rudder = held(KEYS.left) - held(KEYS.right);
        this.stormModel.setBoatInput(throttle, rudder);
    }
}
