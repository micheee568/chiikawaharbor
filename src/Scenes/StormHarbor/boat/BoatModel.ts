import {ASerializable, AShaderMaterial, Color, GetAppState, Quaternion, V2, V3, Vec3, VertexArray3D} from "../../../anigraph";
import {AMeshModel3D} from "../../../anigraph/scene";
import {Boat, BoatControls, HARBOR_HALF_SIZE, WATER_LEVEL, WIND_DIRECTION} from "../StormHarborConstants";
import {HarborObjectShaderModel} from "../objects/HarborObjectShaderModel";
import {WaveSet} from "../waves/WaveSet";
import {BoatGeometry} from "./BoatGeometry";
import {BoatPartModel} from "./BoatPartModel";
import {sampleSurfacePose} from "./Buoyancy";
import {DampedSpring} from "./DampedSpring";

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

    hullStripe!: BoatPartModel;
    rail!: BoatPartModel;
    railPosts!: BoatPartModel;
    deckPlanks!: BoatPartModel;
    fittings!: BoatPartModel;
    crates!: BoatPartModel;
    barrel!: BoatPartModel;

    portLight!: BoatPartModel;
    starboardLight!: BoatPartModel;

    motor!: BoatPartModel;
    propeller!: BoatPartModel;
    flag!: BoatPartModel;

    partMaterials: AShaderMaterial[] = [];

    static CreateBoat(material: AShaderMaterial): BoatModel {
        const length = 4;
        const width = 1.6;
        const freeboard = 0.6;

        const boat = new BoatModel(
            BoatGeometry.Hull(length, width, 0.4, freeboard)
        );

        boat.length = length;
        boat.width = width;
        boat.setMaterial(material);

        material.setUniform("specular", 0.01);
        material.setUniform("specularExp", 12);
        material.setUniform("diffuse", 0.2);
        material.setUniform("ambient", 0.05);

        const shader = HarborObjectShaderModel.Instance;

        // materials
        const cabinMaterial = shader.CreateMaterial(undefined, Color.FromString("#6e7d8f"));
        const woodMaterial = shader.CreateMaterial(undefined, Color.FromString("#6b4f3a"));
        const deckMaterial = shader.CreateMaterial(undefined, Color.FromString("#a17b50"));
        const stripeMaterial = shader.CreateMaterial(undefined, Color.FromString("#d8a52b"));
        const metalMaterial = shader.CreateMaterial(undefined, Color.FromString("#454b50"));
        const redMaterial = shader.CreateMaterial(undefined, Color.FromString("#ff2020"), Color.FromString("#ff2020"));
        const greenMaterial = shader.CreateMaterial(undefined, Color.FromString("#20ff50"), Color.FromString("#20ff50"));
        const lanternMaterial = shader.CreateMaterial(undefined, Color.FromString("#fff4c2"), Color.FromString("#ffcc55"));

        const boatMaterials = [
            cabinMaterial,
            woodMaterial,
            deckMaterial,
            stripeMaterial,
            metalMaterial,
            redMaterial,
            greenMaterial,
            lanternMaterial
        ];

        for (const mat of boatMaterials) {
            mat.setUniform("diffuse", 0.5);
            mat.setUniform("specular", 0.02);
            mat.setUniform("ambient", 0.15);
        }

        boat.partMaterials = [
            cabinMaterial,
            woodMaterial,
            deckMaterial,
            stripeMaterial,
            metalMaterial,
            redMaterial,
            greenMaterial,
            lanternMaterial
        ];

        // helper to create and attach a boat component
        const addPart = (
            geometry: VertexArray3D,
            partMaterial: AShaderMaterial
        ): BoatPartModel => {
            const part = BoatPartModel.CreatePart(geometry, partMaterial);
            boat.addChild(part);
            return part;
        };

        // hull deets
        boat.hullStripe = addPart(
            BoatGeometry.HullStripe(length, width, freeboard, 0.18, 0.28),
            stripeMaterial
        );

        boat.rail = addPart(
            BoatGeometry.Rail(length, width, freeboard, 0.12, 0.06),
            woodMaterial
        );

        boat.railPosts = addPart(
            BoatGeometry.RailPosts(length, width, freeboard),
            woodMaterial
        );

        boat.deckPlanks = addPart(
            BoatGeometry.DeckPlanks(freeboard),
            deckMaterial
        );

        boat.fittings = addPart(
            BoatGeometry.Fittings(freeboard),
            metalMaterial
        );

        // CARGO
        boat.crates = addPart(
            BoatGeometry.Crates(freeboard),
            deckMaterial
        );

        boat.barrel = addPart(
            BoatGeometry.Barrel(freeboard),
            woodMaterial
        );

        // cabin
        boat.cabin = addPart(
            VertexArray3D.Box3D(
                V3(-1.5, -0.55, 0.6),
                V3(-0.3, 0.55, 1.3)
            ),
            cabinMaterial
        );

        // mast
        boat.mast = addPart(
            VertexArray3D.Box3D(
                V3(0.05, -0.05, 0.6),
                V3(0.15, 0.05, 2.6)
            ),
            woodMaterial
        );

        // lantern
        boat.lantern = addPart(
            VertexArray3D.Sphere(0.15, 16, 12),
            lanternMaterial
        );
        boat.lantern.prsa.position = V3(0.1, 0, 2.7);

        // port light (left side, +Y)
        boat.portLight = addPart(
            VertexArray3D.Sphere(0.09, 12, 8),
            redMaterial
        );
        boat.portLight.prsa.position = V3(0.9, 0.72, 0.85);

        // starboard light (right side, -Y)
        boat.starboardLight = addPart(
            VertexArray3D.Sphere(0.09, 12, 8),
            greenMaterial
        );
        boat.starboardLight.prsa.position = V3(0.9, -0.72, 0.85);

        // stern motor
        boat.motor = addPart(
            BoatGeometry.MotorBody(),
            metalMaterial
        );
        boat.motor.prsa.position = V3(-1.85, 0, 0.6);

        // propeller is a child of the motor, so it follows its rotation
        boat.propeller = BoatPartModel.CreatePart(
            BoatGeometry.Propeller(),
            metalMaterial
        );
        boat.propeller.prsa.position = V3(0, 0, -0.85);
        boat.motor.addChild(boat.propeller);

        // flag at the top of the mast
        boat.flag = addPart(
            BoatGeometry.Pennant(),
            redMaterial
        );
        boat.flag.prsa.position = V3(0.15, 0, 2.55);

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
        // first frame has no time step and long pauses are capped.
        const dt = this.lastT === undefined ? 0 : Math.min(0.05, Math.max(0, t - this.lastT));
        this.lastT = t;
        this.stepSteering(dt, stormLevel);
        this.stepFloating(waves, t, dt, stormLevel);
        this.applyTransform();
        this.updateBoatDetails(t, stormLevel);
    }

    stepSteering(dt: number, stormLevel: number) {
        const appState = GetAppState();
        const thrust: number = appState.getState(BoatControls.Thrust) ?? 6;
        const turnRate: number = appState.getState(BoatControls.TurnRate) ?? 1.2;
        const windStrength: number = appState.getState(BoatControls.WindStrength) ?? 1;

        // reverse is half as strong as forward
        const drive = this.throttle >= 0 ? this.throttle : this.throttle * Boat.ReverseFactor;
        const accel = drive * thrust - Boat.LinearDrag * this.speed - Boat.QuadDrag * this.speed * Math.abs(this.speed);
        this.speed += accel * dt;

        // no turning in place; turning needs speed
        const authority = Math.max(-1, Math.min(1, this.speed / Boat.TurnSpeedRef));
        this.heading += this.rudder * turnRate * authority * dt;

        const forward = this.forwardDirection();
        this.x += forward.x * this.speed * dt;
        this.y += forward.y * this.speed * dt;

        // wind drift increases with storm level and wind strength
        const windAmount = stormLevel * windStrength * dt;
        this.x += WIND_DIRECTION.x * windAmount;
        this.y += WIND_DIRECTION.y * windAmount;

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

    stepFloating(waves: WaveSet, t: number, dt: number, stormLevel: number) {
        const floatOn = GetAppState().getState(BoatControls.FloatOn) ?? true;

        if (!floatOn) {
            this.height = WATER_LEVEL;
            this.heightVelocity = 0;

            this.pitch = 0;
            this.pitchVelocity = 0;

            this.roll = 0;
            this.rollVelocity = 0;

            return;
        }

        // Where the water wants the hull to be.
        const target = sampleSurfacePose(
            waves,
            V2(this.x, this.y),
            this.heading,
            this.length,
            this.width,
            t
        );

        // Reduce spring stiffness during storms so the boat lags behind the waves.
        const stiffnessScale = 1 - 0.3 * stormLevel;

        const [height, heightVelocity] = DampedSpring.step(
            this.height,
            this.heightVelocity,
            target.height,
            30 * stiffnessScale,
            6,
            dt
        );
        this.height = height;
        this.heightVelocity = heightVelocity;

        const [pitch, pitchVelocity] = DampedSpring.step(
            this.pitch,
            this.pitchVelocity,
            target.pitch,
            20 * stiffnessScale,
            4,
            dt
        );
        this.pitch = Math.max(-0.5, Math.min(0.5, pitch));
        this.pitchVelocity = pitchVelocity;

        const [roll, rollVelocity] = DampedSpring.step(
            this.roll,
            this.rollVelocity,
            target.roll,
            20 * stiffnessScale,
            4,
            dt
        );
        this.roll = Math.max(-0.5, Math.min(0.5, roll));
        this.rollVelocity = rollVelocity;
    }

    applyTransform() {
        this.prsa.position = V3(this.x, this.y, this.height);
        // rotations apply right to left
        this.prsa.rotation = Quaternion.RotationZ(this.heading)
            .times(Quaternion.RotationY(-this.pitch))
            .times(Quaternion.RotationX(this.roll));
    }

    bowWorldPosition(): Vec3 {
        const localBowPosition = V3(this.length / 2, 0, 0);
        return this.transform.appliedToPoint(localBowPosition);
    }

    forwardDirection(): Vec3 {
        return V3(Math.cos(this.heading), Math.sin(this.heading), 0);
    }

    buoyancySampleWorldPositions(): Vec3[] {
        const localPoints = [
            V3(-this.length / 2, -this.width / 2, 0),
            V3(-this.length / 2, this.width / 2, 0),
            V3(this.length / 2, -this.width / 2, 0),
            V3(this.length / 2, this.width / 2, 0)
        ];

        return localPoints.map(point =>
            this.transform.appliedToPoint(point)
        );
    }

    updateBoatDetails(t: number, stormLevel: number) {
        // Motor turns with the rudder
        this.motor.prsa.rotation = Quaternion.RotationZ(
            -this.rudder * 0.45
        );

        // propeller spins
        this.propeller.prsa.rotation = Quaternion.RotationX(t * 8);

        // flag follows the wind direction relative to the boat
        const windAngle = Math.atan2(
            WIND_DIRECTION.y,
            WIND_DIRECTION.x
        );

        const relativeWindAngle = windAngle - this.heading;

        // flutter becomes more noticeable during storms
        const flutter = Math.sin(t * (5 + stormLevel * 8))
            * (0.04 + stormLevel * 0.12);

        this.flag.prsa.rotation = Quaternion.RotationZ(
            relativeWindAngle + flutter
        ).times(
            Quaternion.RotationY(
                Math.sin(t * 7) * (0.04 + stormLevel * 0.1)
            )
        );
    }

}
