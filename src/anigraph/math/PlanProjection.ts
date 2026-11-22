/**
 * @file Pure helpers for drawing 3D node models in a 2D (Two.js) window: projecting a 3D transform to a 2D plan pose,
 * and lifting a 2D plan drag back to a 3D change. `ATwoJSProjectedNodeView` uses them, so views that draw 3D models in
 * Two.js don't each re-derive the axis mapping.
 *
 * Each projection picks two world axes as the screen's x and y (y pointing down the screen, as in Two.js and SVG):
 * - `XZ_TOP_DOWN`: screen x = world x, screen y = world z. A plan view looking straight down -y; world +z points down
 *   the screen. A yaw by angle `a` about +y appears as a 2D rotation by `-a`.
 * - `XY_FRONT`: screen x = world x, screen y = world y (a front view; pair it with a camera that flips y, i.e.
 *   `TwoJSConvention.WORLD_Y_UP`, so +y points up).
 * - `ZY_SIDE`: screen x = world z, screen y = world y (a side view, again usually with `WORLD_Y_UP`).
 *
 * The 2D pose comes from the rows and columns of the 3D matrix for those two axes. That is exact when the transform's
 * rotation is about the remaining (projection) axis, e.g. yaw-only for `XZ_TOP_DOWN`; with other rotations the result
 * is the 2D part of the matrix, an approximation.
 */
import {Mat3, Mat4, V2, V3, Vec2, Vec3} from "./linalg";

/** Which two world axes become the 2D drawing's x and y (see the file docs). */
export enum PlanProjection {
    XZ_TOP_DOWN = "XZ_TOP_DOWN",
    XY_FRONT = "XY_FRONT",
    ZY_SIDE = "ZY_SIDE",
}

/** The world axis indices (0 = x, 1 = y, 2 = z) used as screen x and screen y, and the axis that is dropped. */
export function PlanProjectionAxes(projection: PlanProjection): {u: number, v: number, normal: number} {
    switch (projection) {
        case PlanProjection.XZ_TOP_DOWN:
            return {u: 0, v: 2, normal: 1};
        case PlanProjection.XY_FRONT:
            return {u: 0, v: 1, normal: 2};
        case PlanProjection.ZY_SIDE:
            return {u: 2, v: 1, normal: 0};
        default:
            throw new Error(`Unknown plan projection: ${projection}`);
    }
}

/** Returns component `axis` (0, 1, 2) of `v`. */
function axisComponent(v: Vec3, axis: number): number {
    return axis === 0 ? v.x : (axis === 1 ? v.y : v.z);
}

/** A 2D plan pose: position, rotation (radians, Two.js sense: +x turning toward +y), and uniform scale. */
export interface PlanPose2D {
    position: Vec2;
    rotation: number;
    scale: number;
}

/**
 * Projects a 3D matrix (row-major `Mat4`) to the 2D affine `Mat3` that draws it in the plan: rows and columns `u`
 * and `v` of the rotation/scale block, and the `u`/`v` translation components.
 */
export function ProjectMatrixToPlan(matrix: Mat4, projection: PlanProjection = PlanProjection.XZ_TOP_DOWN): Mat3 {
    const {u, v} = PlanProjectionAxes(projection);
    const e = matrix.elements;
    const m = (row: number, col: number) => e[4 * row + col];
    return new Mat3([
        m(u, u), m(u, v), m(u, 3),
        m(v, u), m(v, v), m(v, 3),
        0, 0, 1,
    ]);
}

/**
 * Projects a 3D transform to a 2D plan pose (see {@link PlanPose2D}). `transform` is anything with `getMatrix()`
 * returning a `Mat4` (e.g. a `NodeTransform3D`). The scale is the length of the projected local x axis.
 */
export function ProjectTransformToPlan(transform: {getMatrix(): any}, projection: PlanProjection = PlanProjection.XZ_TOP_DOWN): PlanPose2D {
    const m = ProjectMatrixToPlan(transform.getMatrix() as Mat4, projection);
    return {
        position: V2(m.m02, m.m12),
        rotation: Math.atan2(m.m10, m.m00),
        scale: Math.sqrt(m.m00 * m.m00 + m.m10 * m.m10),
    };
}

/** Projects a 3D point to the plan: its `u` and `v` components. */
export function ProjectPointToPlan(point: Vec3, projection: PlanProjection = PlanProjection.XZ_TOP_DOWN): Vec2 {
    const {u, v} = PlanProjectionAxes(projection);
    return V2(axisComponent(point, u), axisComponent(point, v));
}

/**
 * Turns a 2D plan displacement into the 3D displacement that produces it: the plan's x goes to world axis `u`, its y
 * to world axis `v`, and the dropped axis doesn't change. Use it to move a 3D node by a drag in a plan view (e.g.
 * `XZ_TOP_DOWN`: plan (dx, dy) becomes world (dx, 0, dy)).
 */
export function LiftPlanDelta(planDelta: Vec2, projection: PlanProjection = PlanProjection.XZ_TOP_DOWN): Vec3 {
    const {u, v} = PlanProjectionAxes(projection);
    const c = [0, 0, 0];
    c[u] = planDelta.x;
    c[v] = planDelta.y;
    return V3(c[0], c[1], c[2]);
}

/**
 * Returns `current` (a 3D point) moved so that it projects to `planPoint`, keeping its component along the dropped
 * axis (e.g. a node's height for `XZ_TOP_DOWN`).
 */
export function LiftPlanPoint(planPoint: Vec2, current: Vec3, projection: PlanProjection = PlanProjection.XZ_TOP_DOWN): Vec3 {
    const {u, v} = PlanProjectionAxes(projection);
    const c = [current.x, current.y, current.z];
    c[u] = planPoint.x;
    c[v] = planPoint.y;
    return V3(c[0], c[1], c[2]);
}
