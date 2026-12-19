import {ALabel} from "../../../anigraph";
import type {AInteractionEvent, ASceneController} from "../../../anigraph";
import {ASceneInteractionMode} from "../../../anigraph/scene/interactionmodes/ASceneInteractionMode";
import type {StormHarborSceneModel} from "../StormHarborSceneModel";

const KEYS = {
    forward: ["w", "W", "ArrowUp"],
    back: ["s", "S", "ArrowDown"],
    left: ["a", "A", "ArrowLeft"],
    right: ["d", "D", "ArrowRight"],
};

//cHeld: boolean = false;

// Pixel movement is converted into radians of camera orbit.
const ORBIT_SENSITIVITY = 0.005;

@ALabel("BoatMode")
export class BoatMode extends ASceneInteractionMode {
    static MODE_NAME = "Boat";

    lastCursor?: {x: number, y: number};
    cHeld : boolean = false;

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
        this.stormModel.chaseCameraActive = false;
        this.stormModel.setBoatInput(0, 0);
        this.lastCursor = undefined;
    }

    onDragStart(event: AInteractionEvent): void {
        const c = event.cursorPosition;
        this.lastCursor = c ? {x: c.x, y: c.y} : undefined;
    }

    onDragMove(
        event: AInteractionEvent,
        interaction?: {dragDelta: {x: number, y: number}}
    ): void {
        const c = event.cursorPosition;

        let dx = 0;
        let dy = 0;

        if (interaction) {
            // ADragInteraction provides this movement in pixels.
            dx = interaction.dragDelta.x;
            dy = interaction.dragDelta.y;
        } else if (c && this.lastCursor) {
            // Fallback: calculate pixel movement from consecutive cursor positions.
            dx = c.x - this.lastCursor.x;
            dy = c.y - this.lastCursor.y;
        }

        // Drag right turns the view left; drag down lifts the camera.
        this.stormModel.orbitChaseCamera(
            -dx * ORBIT_SENSITIVITY,
            dy * ORBIT_SENSITIVITY
        );

        this.lastCursor = c ? {x: c.x, y: c.y} : undefined;
    }

    onDragEnd(event: AInteractionEvent): void {
        this.lastCursor = undefined;
    }

    onWheelMove(event: AInteractionEvent): void {
        const delta = event.wheelDelta.y || event.wheelDelta.x;
        this.stormModel.zoomChaseCamera(Math.exp(delta * 0.002));
    }

    timeUpdate(t: number, ...args: any[]): void {
        super.timeUpdate(t, ...args);

        const down = this.getKeyDownState();
        const held = (keys: string[]) => keys.some(k => down[k]) ? 1 : 0;

        const throttle = held(KEYS.forward) - held(KEYS.back);
        const rudder = held(KEYS.left) - held(KEYS.right);

        this.stormModel.setBoatInput(throttle, rudder);
    }

    onKeyDown(event: AInteractionEvent): void {
        if ((event.key === "c" || event.key === "C") && !this.cHeld) {
            this.cHeld = true;
            this.stormModel.toggleCameraMode();
        }
    }

    onKeyUp(event: AInteractionEvent): void {
        if (event.key === "c" || event.key === "C") {
            this.cHeld = false;
        }
    }
}
