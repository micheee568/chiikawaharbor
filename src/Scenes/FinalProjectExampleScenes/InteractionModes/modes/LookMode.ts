import {AInteractionEvent, AKeyboardInteraction, ALabel, NodeTransform3D, V3, Vec3} from "../../../../anigraph";
import {ASceneInteractionMode} from "../../../../anigraph/scene/interactionmodes/ASceneInteractionMode";
import {AScenePointerLockInteractionMode} from "../../../../anigraph/starter/interactionmodes/AScenePointerLockInteractionMode";
import type {InteractionModesSceneController} from "../InteractionModesSceneController";

/** Movement keys, in both cases (`keysDownState` is keyed by `event.key`, which is uppercase while Shift is held). */
const KEYS = {forward: ["w", "W"], back: ["s", "S"], left: ["a", "A"], right: ["d", "D"], up: ["e", "E"], down: ["q", "Q"]};

/**
 * # Look mode: a first-person camera with pointer lock
 *
 * Built on the engine's `AScenePointerLockInteractionMode`:
 * - **Click** the canvas to lock the pointer (the base class does this); **Esc** releases it (the browser does this).
 * - While locked, the cursor is hidden and `onMouseMove` gets how far the mouse moved (it can move forever without
 *   hitting the edge of the screen). That turns the camera: `yaw` about the up (z) axis and `pitch` up and down.
 * - **W/A/S/D** move along the ground and **E/Q** up and down, polled every frame in `timeUpdate`.
 * - `beforeDeactivate` releases the lock, so switching modes with a key doesn't leave the cursor captured.
 *
 * The camera moves straight to where the input says; nothing is smoothed.
 */
@ALabel("fpexamples.interactionmodes.LookMode")
export class LookMode extends AScenePointerLockInteractionMode {
    static MODE_NAME = "Look";

    /** Heading, in radians about +z (0 looks along +x). */
    yaw: number = 0;
    /** Up/down angle, in radians (0 is level). */
    pitch: number = 0;
    /** Movement speed, in world units per second. */
    moveSpeed: number = 4;
    /** Radians of turn per pixel of mouse movement. */
    turnPerPixel: number = 0.0025;
    protected _lastTime?: number;

    constructor(owner?: InteractionModesSceneController) {
        super(LookMode.MODE_NAME, owner);
    }

    get owner(): InteractionModesSceneController {
        return this._owner as InteractionModesSceneController;
    }

    /** Start from wherever the camera is now, so switching modes doesn't make it jump. */
    beforeActivate(...args: any[]): void {
        super.beforeActivate(...args); // connects the pointer-lock listeners
        const f: Vec3 = this.camera.forward;
        this.yaw = Math.atan2(f.y, f.x);
        this.pitch = Math.asin(Math.max(-1, Math.min(1, f.z)));
        this._lastTime = undefined;
    }

    beforeDeactivate(...args: any[]): void {
        if (this.isLocked) {
            this.unlockPointer();
        }
        super.beforeDeactivate(...args); // disconnects the pointer-lock listeners
    }

    /** The direction the camera looks, from `yaw` and `pitch`. */
    get forward(): Vec3 {
        const c = Math.cos(this.pitch);
        return V3(c * Math.cos(this.yaw), c * Math.sin(this.yaw), Math.sin(this.pitch));
    }

    /** Points the camera along `yaw` and `pitch`, at `eye` (or where it is now). */
    applyCamera(eye?: Vec3) {
        const e = eye ?? this.camera.position;
        this.cameraModel.setTransform(NodeTransform3D.LookAt(e, e.plus(this.forward), V3(0, 0, 1)));
    }

    onMouseMove(event: AInteractionEvent): void {
        if (!this.isLocked) return;
        const m = ASceneInteractionMode.GetMouseEventMovement(event);
        this.yaw -= m.x * this.turnPerPixel;
        // Keep pitch short of straight up or down, where "up" would be ambiguous.
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - m.y * this.turnPerPixel));
        this.applyCamera();
    }

    onKeyDown(event: AInteractionEvent, interaction: AKeyboardInteraction): void {
        this.owner.handleModeKey(event);
    }

    /** Moves with the held keys, by speed times the time since the last frame. */
    timeUpdate(t: number, ...args: any[]): void {
        super.timeUpdate(t, ...args);
        const dt = this._lastTime === undefined ? 0 : Math.min(0.1, Math.max(0, t - this._lastTime));
        this._lastTime = t;
        if (dt === 0) return;
        const down = this.getKeyDownState();
        const held = (keys: string[]) => keys.some(k => down[k]) ? 1 : 0;
        const forward = held(KEYS.forward) - held(KEYS.back);
        const right = held(KEYS.right) - held(KEYS.left);
        const up = held(KEYS.up) - held(KEYS.down);
        if (!forward && !right && !up) return;
        // Level directions: forward along the heading, right at 90° to it.
        const heading = V3(Math.cos(this.yaw), Math.sin(this.yaw), 0);
        const side = V3(Math.sin(this.yaw), -Math.cos(this.yaw), 0);
        const step = heading.times(forward).plus(side.times(right)).plus(V3(0, 0, up)).times(this.moveSpeed * dt);
        const e = this.camera.position.plus(step);
        // Stay above the ground.
        this.applyCamera(V3(e.x, e.y, Math.max(0.3, e.z)));
    }
}
