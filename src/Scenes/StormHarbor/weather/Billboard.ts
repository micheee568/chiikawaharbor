import {Mat4, V3, V4, Vec3} from "../../../anigraph";

function fromAxes(a: Vec3, b: Vec3, n: Vec3, p: Vec3): Mat4 {
    return Mat4.FromColumns(V4(a.x, a.y, a.z, 0), V4(b.x, b.y, b.z, 0), V4(n.x, n.y, n.z, 0), V4(p.x, p.y, p.z, 1));
}

export function sphericalBillboard(position: Vec3, size: number, cameraRight: Vec3, cameraUp: Vec3): Mat4 {
    return fromAxes(cameraRight.times(size), cameraUp.times(size), cameraRight.cross(cameraUp), position);
}

export function axialBillboard(position: Vec3, axis: Vec3, length: number, width: number, cameraPosition: Vec3): Mat4 {
    const along = axis.getNormalized();
    let side = along.cross(cameraPosition.minus(position));
    if (side.L2() < 1e-6) {
        // axis points straight at the camera, so the streak is seen end-on & any perpendicular side works
        side = along.cross(Math.abs(along.z) < 0.9 ? V3(0, 0, 1) : V3(1, 0, 0));
    }
    const a = side.getNormalized().times(width);
    const b = along.times(length);
    return fromAxes(a, b, a.cross(b).getNormalized(), position);
}
