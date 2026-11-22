import {AInteractionEvent, ALabel, ANodeModel3D, NodeTransform3D, V3, Vec3} from "../../../../anigraph";
import type {ASceneController} from "../../../../anigraph";
import {ASceneInteractionMode} from "../../../../anigraph/scene/interactionmodes/ASceneInteractionMode";

/**
 * What a scene model must provide to use {@link ExampleWalkInteractionMode}: a player node to follow, and a method
 * that walks it. Walking is the scene model's job (not the mode's) because it may involve other nodes, e.g. keeping
 * the player on the terrain.
 */
export interface WalkingSceneModel {
    /** The node the camera follows. Its position is its feet; `heading` is the way it faces (radians about +z). */
    player: ANodeModel3D & { heading: number };

    /**
     * Turns and moves the player.
     * @param forward -1 (back) to 1 (forward)
     * @param turn -1 (turn right) to 1 (turn left)
     * @param dt the time step, in seconds
     */
    walkPlayer(forward: number, turn: number, dt: number): void;
}

/** Keys for each direction, in both cases (`keysDownState` is keyed by `event.key`, which is uppercase with Shift). */
const KEYS = {
    forward: ["w", "W", "ArrowUp"],
    back: ["s", "S", "ArrowDown"],
    left: ["a", "A", "ArrowLeft"],
    right: ["d", "D", "ArrowRight"],
};

/**
 * # Walk mode: steer a player with held keys, with a camera that follows it
 *
 * - **Held keys, polled every frame.** Key-down events arrive once (then repeat at the keyboard's repeat rate), which
 *   is no good for smooth movement. Instead, `timeUpdate(t)` runs every frame and checks which keys are *currently*
 *   held with `getKeyDownState()`, then moves by an amount proportional to the time since the last frame.
 *   W/S (or ↑/↓) walk forward/back and A/D (or ←/→) turn.
 * - **A rigid follow camera.** Every frame the camera is put at a fixed offset behind and above the player, looking at
 *   it. It snaps there exactly, with no lag or easing. The mouse wheel changes the distance.
 * - **The mode only translates input.** It calls `model.walkPlayer(...)`; the scene model decides what walking means.
 *
 * Use it from a scene controller's `initInteractions`:
 * ```ts
 * this.defineInteractionMode("Walk", new ExampleWalkInteractionMode(this));
 * ```
 */
@ALabel("fpexamples.common.ExampleWalkInteractionMode")
export class ExampleWalkInteractionMode extends ASceneInteractionMode {
    static MODE_NAME = "Walk";

    /** Camera distance behind the player, in world units. The wheel changes it. */
    followDistance: number = 4;
    /** Camera height above the player's feet. */
    followHeight: number = 2.5;
    /** The point the camera looks at, above the player's feet. */
    lookHeight: number = 0.6;

    /** Controller time at the previous `timeUpdate`, or undefined right after activation. */
    protected _lastTime?: number;

    constructor(owner?: ASceneController, name: string = ExampleWalkInteractionMode.MODE_NAME) {
        super(name, owner);
    }

    /** The scene model, typed as one that has a player to walk. */
    get walkingModel(): WalkingSceneModel {
        return this.owner.model as unknown as WalkingSceneModel;
    }

    /** Put the camera behind the player as soon as the mode becomes active. */
    afterActivate(...args: any[]): void {
        super.afterActivate(...args);
        this._lastTime = undefined;
        this.placeCamera();
    }

    /** Puts the camera at the fixed offset behind and above the player, looking at it. */
    placeCamera() {
        const player = this.walkingModel.player;
        if (!player) return;
        const feet: Vec3 = player.transform.getPosition();
        const behind = V3(-Math.cos(player.heading), -Math.sin(player.heading), 0).times(this.followDistance);
        const eye = feet.plus(behind).plus(V3(0, 0, this.followHeight));
        const target = feet.plus(V3(0, 0, this.lookHeight));
        // LookAt(eye, target, up): z is up in these scenes.
        this.cameraModel.setTransform(NodeTransform3D.LookAt(eye, target, V3(0, 0, 1)));
    }

    /** The wheel moves the camera closer or farther (`wheelDelta` is in pixels in every browser). */
    onWheelMove(event: AInteractionEvent): void {
        const delta = event.wheelDelta.y || event.wheelDelta.x;
        this.followDistance = Math.min(15, Math.max(1.5, this.followDistance * Math.exp(delta * 0.002)));
        this.placeCamera();
    }

    /** Runs every frame (on the controller's clock): walk with the held keys, then re-place the camera. */
    timeUpdate(t: number, ...args: any[]): void {
        super.timeUpdate(t, ...args);
        // Clamp the step so a long pause (e.g. a hidden browser tab) doesn't make the player jump.
        const dt = this._lastTime === undefined ? 0 : Math.min(0.1, Math.max(0, t - this._lastTime));
        this._lastTime = t;
        const down = this.getKeyDownState();
        const held = (keys: string[]) => keys.some(k => down[k]) ? 1 : 0;
        const forward = held(KEYS.forward) - held(KEYS.back);
        const turn = held(KEYS.left) - held(KEYS.right);
        if (dt > 0 && (forward !== 0 || turn !== 0)) {
            this.walkingModel.walkPlayer(forward, turn, dt);
        }
        // Every frame, even when not walking: the player's height may change under it.
        this.placeCamera();
    }
}
