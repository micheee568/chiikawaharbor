import {Mat4, V3, Vec2, Vec3, Vec4} from "../../../../anigraph";

/**
 * Where the ray from `near` through `far` meets the horizontal plane `z = height`, or `undefined` if the ray is
 * (nearly) parallel to the plane or meets it behind `near` (e.g. the cursor points above the horizon).
 */
export function RayPlaneIntersectionZ(near: Vec3, far: Vec3, height: number = 0): Vec3 | undefined {
    const d = far.minus(near);
    if (Math.abs(d.z) < 1e-9) return undefined;
    const s = (height - near.z) / d.z;
    if (s <= 0) return undefined;
    return V3(near.x + d.x * s, near.y + d.y * s, height);
}

/**
 * The point on the horizontal plane `z = height` under the cursor, or `undefined` if the cursor's ray doesn't hit it.
 *
 * How it works: the cursor's position in normalized device coordinates (NDC, -1 to 1 across the window) is a line of
 * points from the near plane (NDC z = -1) to the far plane (NDC z = 1). Multiplying those two points by the inverse of
 * the camera's projection-times-view matrix (`PV`) gives them in world coordinates. Then intersect that ray with the
 * plane.
 * @param PV the camera's projection times view matrix (`camera.PV`)
 * @param ndcCursor the cursor in NDC (`event.ndcCursor`)
 * @param height the plane's height
 */
export function GroundPointAtCursor(PV: Mat4, ndcCursor: Vec2 | undefined | null, height: number = 0): Vec3 | undefined {
    if (!ndcCursor || !isFinite(ndcCursor.x) || !isFinite(ndcCursor.y)) return undefined;
    const inversePV = PV.getInverse();
    const near = inversePV.times(new Vec4(ndcCursor.x, ndcCursor.y, -1, 1)).Point3D;
    const far = inversePV.times(new Vec4(ndcCursor.x, ndcCursor.y, 1, 1)).Point3D;
    return RayPlaneIntersectionZ(near, far, height);
}
