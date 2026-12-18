import {NodeTransform3D, V3, Vec3} from "../../../anigraph";
import {WaveSet} from "../waves/WaveSet";
import {BoatModel} from "./BoatModel";

export class ChaseCamera {
    distance: number = 9;
    height: number = 3.5;
    lookAhead: number = 2;
    positionTau: number = 0.35;
    lookTau: number = 0.15;
    minClearance: number = 0.8;

    eye?: Vec3;
    look?: Vec3;
    orbitYaw: number = 0;
    orbitPitch: number = 0;
    smoothing: boolean = true;

    computeGoal(boat: BoatModel): {eye: Vec3, look: Vec3} {
        const position = boat.transform.getPosition();
        const heading = boat.heading;
        // straight behind the boat, then up
        const behind = V3(-Math.cos(heading), -Math.sin(heading), 0).times(this.distance);
        const eye = position.plus(behind).plus(V3(0, 0, this.height));
        const look = position.plus(V3(0, 0, 1));
        return {eye, look};
    }

    update(boat: BoatModel, waves: WaveSet, t: number, dt: number): NodeTransform3D {
        const goal = this.computeGoal(boat);
        return NodeTransform3D.LookAt(goal.eye, goal.look, V3(0, 0, 1));
    }

    addOrbit(dYaw: number, dPitch: number) {}

    zoom(factor: number) {}

    snap() {
        this.eye = undefined;
        this.look = undefined;
    }
}