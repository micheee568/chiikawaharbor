import {NodeTransform3D, V3, Vec3} from "../../../anigraph";
import {WATER_LEVEL} from "../StormHarborConstants";

export function reflectPointAcrossWater(p: Vec3, level: number = WATER_LEVEL): Vec3 {
    return V3(p.x, p.y, 2 * level - p.z);
}

export function reflectDirectionAcrossWater(v: Vec3): Vec3 {
    return V3(v.x, v.y, -v.z);
}

//pos and orientation of 2nd camera ==> under water, sees reflection
export function reflectedCameraPose(eye: Vec3, forward: Vec3, up: Vec3, level: number = WATER_LEVEL): NodeTransform3D {
    const e = reflectPointAcrossWater(eye, level);
    const f = reflectDirectionAcrossWater(forward);
    const u = reflectDirectionAcrossWater(up);
    return NodeTransform3D.LookAt(e, e.plus(f), u);
}
