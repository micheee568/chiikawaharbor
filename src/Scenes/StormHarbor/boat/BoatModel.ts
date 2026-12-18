import {ASerializable, AShaderMaterial, Color, GetAppState, Quaternion, V3, Vec3, VertexArray3D} from "../../../anigraph";
import {AMeshModel3D} from "../../../anigraph/scene";
import {Boat, BoatControls, HARBOR_HALF_SIZE, WATER_LEVEL} from "../StormHarborConstants";
import {HarborObjectShaderModel} from "../objects/HarborObjectShaderModel";
import {WaveSet} from "../waves/WaveSet";
import {BoatGeometry} from "./BoatGeometry";
import {BoatPartModel} from "./BoatPartModel";

@ASerializable("BoatModel")
export class BoatModel extends AMeshModel3D {
    // steering
    x: number = 0;
    y: number = 0;
    heading: number = 0;
    speed: number = 0;
    throttle: number = 0;
    rudder: number = 0;

    // floating
    height: number = WATER_LEVEL;
    heightVelocity: number = 0;
    pitch: number = 0;
    pitchVelocity: number = 0;
    roll: number = 0;
    rollVelocity: number = 0;

    length: number = 4;
    width: number = 1.6;
    lastT?: number;

    cabin!: BoatPartModel;
    mast!: BoatPartModel;
    lantern!: BoatPartModel;
    partMaterials: AShaderMaterial[] = [];

    static CreateBoat(material: AShaderMaterial): BoatModel {
        const boat = new BoatModel(BoatGeometry.Hull(4, 1.6, 0.4, 0.6));
        boat.setMaterial(material);

        const shader = HarborObjectShaderModel.Instance;
        const cabinMaterial = shader.CreateMaterial(undefined, Color.FromString("#c9d8e6"));
        const mastMaterial = shader.CreateMaterial(undefined, Color.FromString("#6b4f3a"));
        // warm yellow glow so the lantern stays visible in the dark
        const lanternMaterial = shader.CreateMaterial(undefined, Color.FromString("#fff4c2"), Color.FromString("#ffcc55"));
        boat.partMaterials = [cabinMaterial, mastMaterial, lanternMaterial];

        // cabin toward the stern, mast in the middle, lantern on top of the mast
        boat.cabin = BoatPartModel.CreatePart(VertexArray3D.Box3D(V3(-1.5, -0.55, 0.6), V3(-0.3, 0.55, 1.3)), cabinMaterial);
        boat.mast = BoatPartModel.CreatePart(VertexArray3D.Box3D(V3(0.05, -0.05, 0.6), V3(0.15, 0.05, 2.6)), mastMaterial);
        boat.lantern = BoatPartModel.CreatePart(VertexArray3D.Sphere(0.15, 16, 12), lanternMaterial);
        boat.lantern.prsa.position = V3(0.1, 0, 2.7);

        boat.addChild(boat.cabin);
        boat.addChild(boat.mast);
        boat.addChild(boat.lantern);
        return boat;
    }

    materials(): AShaderMaterial[] {
        return this.partMaterials;
    }

    setInput(throttle: number, rudder: number) {
        this.throttle = Math.max(-1, Math.min(1, throttle));
        this.rudder = Math.max(-1, Math.min(1, rudder));
    }

    update(t: number, waves: WaveSet, stormLevel: number) {
        // first frame has no time step and long pauses are capped
        const dt = this.lastT === undefined ? 0 : Math.min(0.05, Math.max(0, t - this.lastT));
        this.lastT = t;
        this.stepSteering(dt, stormLevel);
        this.applyTransform();
    }

    stepSteering(dt: number, stormLevel: number) {
        const appState = GetAppState();
        const thrust: number = appState.getState(BoatControls.Thrust) ?? 6;
        const turnRate: number = appState.getState(BoatControls.TurnRate) ?? 1.2;

        // reverse is half as strong as forward
        const drive = this.throttle >= 0 ? this.throttle : this.throttle * Boat.ReverseFactor;
        const accel = drive * thrust - Boat.LinearDrag * this.speed - Boat.QuadDrag * this.speed * Math.abs(this.speed);
        this.speed += accel * dt;

        // no turning in place, turning needs speed
        const authority = Math.max(-1, Math.min(1, this.speed / Boat.TurnSpeedRef));
        this.heading += this.rudder * turnRate * authority * dt;

        const forward = this.forwardDirection();
        this.x += forward.x * this.speed * dt;
        this.y += forward.y * this.speed * dt;

        // soft wall around the harbor
        const limit = HARBOR_HALF_SIZE - Boat.WallMargin;
        if (Math.abs(this.x) > limit && this.speed * forward.x * Math.sign(this.x) > 0) {
            this.speed *= 1 - forward.x * forward.x;
        }
        if (Math.abs(this.y) > limit && this.speed * forward.y * Math.sign(this.y) > 0) {
            this.speed *= 1 - forward.y * forward.y;
        }
        this.x = Math.max(-limit, Math.min(limit, this.x));
        this.y = Math.max(-limit, Math.min(limit, this.y));
    }

    stepFloating(waves: WaveSet, t: number, dt: number) {}

    applyTransform() {
        this.prsa.position = V3(this.x, this.y, this.height);
        // rotations apply right to left
        this.prsa.rotation = Quaternion.RotationZ(this.heading)
            .times(Quaternion.RotationY(-this.pitch))
            .times(Quaternion.RotationX(this.roll));
    }

    bowWorldPosition(): Vec3 {
        return V3(0, 0, 0);
    }

    forwardDirection(): Vec3 {
        return V3(Math.cos(this.heading), Math.sin(this.heading), 0);
    }
}
