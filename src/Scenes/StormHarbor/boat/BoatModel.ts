import {ASerializable, AShaderMaterial, Color, V3, Vec3, VertexArray3D} from "../../../anigraph";
import {AMeshModel3D} from "../../../anigraph/scene";
import {WATER_LEVEL} from "../StormHarborConstants";
import {HarborObjectShaderModel} from "../objects/HarborObjectShaderModel";
import {WaveSet} from "../waves/WaveSet";
import {BoatGeometry} from "./BoatGeometry";
import {BoatPartModel} from "./BoatPartModel";

@ASerializable("BoatModel")
export class BoatModel extends AMeshModel3D {
    // steering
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

    stepSteering(dt: number, stormLevel: number) {}

    stepFloating(waves: WaveSet, t: number, dt: number) {}

    applyTransform() {}

    bowWorldPosition(): Vec3 {
        return V3(0, 0, 0);
    }

    forwardDirection(): Vec3 {
        return V3(1, 0, 0);
    }
}
