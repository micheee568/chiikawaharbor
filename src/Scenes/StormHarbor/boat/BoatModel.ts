import {ASerializable, AShaderMaterial, V3, Vec3} from "../../../anigraph";
import {AMeshModel3D} from "../../../anigraph/scene";
import {WATER_LEVEL} from "../StormHarborConstants";
import {WaveSet} from "../waves/WaveSet";
import {BoatGeometry} from "./BoatGeometry";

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

    static CreateBoat(material: AShaderMaterial): BoatModel {
        const boat = new BoatModel(BoatGeometry.Hull(4, 1.6, 0.4, 0.6));
        boat.setMaterial(material);
        return boat;
    }

    setInput(throttle: number, rudder: number) {}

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
