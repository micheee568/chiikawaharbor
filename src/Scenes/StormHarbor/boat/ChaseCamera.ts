import {GetAppState, NodeTransform3D, V3, Vec3} from "../../../anigraph";
import {BoatControls} from "../StormHarborConstants";
import {WaveSet} from "../waves/WaveSet";
import {BoatModel} from "./BoatModel";

export class ChaseCamera {
    distance: number = 9;
    height: number = 3.5;
    lookAhead: number = 2;
    positionTau: number = 0.35;
    lookTau: number = 0.15;
    minClearance: number = 0.8;
    maxSpeedRef: number = 6;

    eye?: Vec3;
    look?: Vec3;
    orbitYaw: number = 0;
    orbitPitch: number = 0;
    idleTime: number = 0;
    smoothing: boolean = true;

    computeGoal(boat: BoatModel): {eye: Vec3, look: Vec3} {
        const position = boat.transform.getPosition();
        const forward = boat.forwardDirection();

        const cosYaw = Math.cos(this.orbitYaw);
        const sinYaw = Math.sin(this.orbitYaw);
        const bx = -forward.x * cosYaw + forward.y * sinYaw;
        const by = -forward.x * sinYaw - forward.y * cosYaw;

        const flat = this.distance * Math.cos(this.orbitPitch);
        const lift = this.distance * Math.sin(this.orbitPitch);

        const eye = position.plus(
            V3(bx * flat, by * flat, this.height + lift)
        );

        const ahead = this.lookAhead * Math.max(0, boat.speed) / this.maxSpeedRef;
        const look = position.plus(V3(0, 0, 1)).plus(forward.times(ahead));

        return {eye, look};
    }

    update(boat: BoatModel, waves: WaveSet, t: number, dt: number): NodeTransform3D {
        const appState = GetAppState();
        this.smoothing = appState.getState(BoatControls.SmoothCamera) ?? true;
        this.positionTau = appState.getState(BoatControls.CameraLag) ?? this.positionTau;

        this.idleTime += dt;
        if (this.idleTime > 2) {
            const recenter = 1 - Math.exp(-dt / 0.8);
            this.orbitYaw -= this.orbitYaw * recenter;
            this.orbitPitch -= this.orbitPitch * recenter;
        }

        const goal = this.computeGoal(boat);

        if (!this.smoothing || this.eye === undefined || this.look === undefined) {
            this.eye = goal.eye;
            this.look = goal.look;
        } else {
            const eyeBlend = 1 - Math.exp(-dt / this.positionTau);
            const lookBlend = 1 - Math.exp(-dt / this.lookTau);

            this.eye = this.eye.plus(goal.eye.minus(this.eye).times(eyeBlend));
            this.look = this.look.plus(goal.look.minus(this.look).times(lookBlend));
        }

        const minZ = waves.heightAt(this.eye.x, this.eye.y, t) + this.minClearance;
        if (this.eye.z < minZ) {
            this.eye = V3(this.eye.x, this.eye.y, minZ);
        }

        return NodeTransform3D.LookAt(this.eye, this.look, V3(0, 0, 1));
    }

    addOrbit(dYaw: number, dPitch: number) {
        const yaw = this.orbitYaw + dYaw;
        this.orbitYaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));

        this.orbitPitch = Math.max(
            -0.3,
            Math.min(1.0, this.orbitPitch + dPitch)
        );

        this.idleTime = 0;
    }

    zoom(factor: number) {
        this.distance = Math.max(4, Math.min(25, this.distance * factor));
    }

    snap() {
        this.eye = undefined;
        this.look = undefined;
    }
}
