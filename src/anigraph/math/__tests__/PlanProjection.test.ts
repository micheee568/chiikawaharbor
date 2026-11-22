/**
 * Tests for `PlanProjection`: projecting 3D transforms and points to a 2D plan, and
 * lifting plan drags back to 3D. In particular, the rotation sign of the top-down projection: a positive yaw about +y
 * (x turning toward -z) must appear as a negative Two.js rotation (`rotation2D = -yaw`), because the plan draws world
 * +z down the screen.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {Mat4, Quaternion, V2, V3, Vec3} from "../linalg";
import {NodeTransform3D} from "../nodetransforms";
import {
    LiftPlanDelta,
    LiftPlanPoint,
    PlanProjection,
    ProjectMatrixToPlan,
    ProjectPointToPlan,
    ProjectTransformToPlan
} from "../PlanProjection";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** Applies a 4x4 row-major matrix to a point (w = 1). */
function transformPoint(m: Mat4, p: Vec3): Vec3 {
    const e = m.elements;
    return V3(
        e[0] * p.x + e[1] * p.y + e[2] * p.z + e[3],
        e[4] * p.x + e[5] * p.y + e[6] * p.z + e[7],
        e[8] * p.x + e[9] * p.y + e[10] * p.z + e[11],
    );
}

describe("XZ_TOP_DOWN rotation sign", () => {
    test("a 90 degree yaw sends local +x to world -z, which the plan draws as screen up: rotation2D = -90 degrees", () => {
        const t = new NodeTransform3D(V3(0, 0, 0), Quaternion.RotationY(Math.PI / 2));
        const worldX = transformPoint(t.getMatrix(), V3(1, 0, 0));
        expect(worldX.x).toBeCloseTo(0, 10);
        expect(worldX.z).toBeCloseTo(-1, 10);

        const pose = ProjectTransformToPlan(t);
        expect(pose.rotation).toBeCloseTo(-Math.PI / 2, 10);
        // In Two.js, rotation r maps local +x to (cos r, sin r): (0, -1), i.e. up the screen, where world -z is drawn.
        expect(Math.cos(pose.rotation)).toBeCloseTo(worldX.x, 10);
        expect(Math.sin(pose.rotation)).toBeCloseTo(worldX.z, 10);
    });

    test("rotation2D = -yaw for several yaw angles", () => {
        for (const yaw of [0.3, 1.0, -0.7, 2.5]) {
            const pose = ProjectTransformToPlan(new NodeTransform3D(V3(), Quaternion.RotationY(yaw)));
            // Compare as directions, so +/- pi wrap-around doesn't matter.
            expect(Math.cos(pose.rotation)).toBeCloseTo(Math.cos(-yaw), 10);
            expect(Math.sin(pose.rotation)).toBeCloseTo(Math.sin(-yaw), 10);
        }
    });
});

describe("ProjectMatrixToPlan", () => {
    test("for yaw + translation + uniform scale, drawing the projected local point equals projecting the world point", () => {
        const t = new NodeTransform3D(V3(2, 5, -3), Quaternion.RotationY(0.8), 1.5);
        const m2 = ProjectMatrixToPlan(t.getMatrix());
        for (const local of [V3(1, 0, 0), V3(0, 0, 1), V3(0.4, 2, -1.2)]) {
            const world = transformPoint(t.getMatrix(), local);
            const planLocal = ProjectPointToPlan(local);
            const drawn = V2(
                m2.m00 * planLocal.x + m2.m01 * planLocal.y + m2.m02,
                m2.m10 * planLocal.x + m2.m11 * planLocal.y + m2.m12,
            );
            expect(drawn.x).toBeCloseTo(world.x, 10);
            expect(drawn.y).toBeCloseTo(world.z, 10);
        }
    });

    test("position projects to (x, z), ignoring height; scale is the uniform scale", () => {
        const pose = ProjectTransformToPlan(new NodeTransform3D(V3(2, 7, -3), undefined, 1.5));
        expect(pose.position.x).toBeCloseTo(2, 10);
        expect(pose.position.y).toBeCloseTo(-3, 10);
        expect(pose.scale).toBeCloseTo(1.5, 10);
        expect(pose.rotation).toBeCloseTo(0, 10);
    });

    test("XY_FRONT and ZY_SIDE pick their axes", () => {
        const t = new NodeTransform3D(V3(1, 2, 3));
        const front = ProjectTransformToPlan(t, PlanProjection.XY_FRONT).position;
        const side = ProjectTransformToPlan(t, PlanProjection.ZY_SIDE).position;
        expect([front.x, front.y]).toEqual([1, 2]);
        expect([side.x, side.y]).toEqual([3, 2]);
    });
});

describe("lifting plan drags back to 3D", () => {
    test("LiftPlanDelta maps plan (dx, dy) to world (dx, 0, dy) for a top-down plan", () => {
        const d = LiftPlanDelta(V2(0.5, -2));
        expect([d.x, d.y, d.z]).toEqual([0.5, 0, -2]);
    });

    test("LiftPlanDelta for the other projections", () => {
        const front = LiftPlanDelta(V2(1, 2), PlanProjection.XY_FRONT);
        const side = LiftPlanDelta(V2(1, 2), PlanProjection.ZY_SIDE);
        expect([front.x, front.y, front.z]).toEqual([1, 2, 0]);
        expect([side.x, side.y, side.z]).toEqual([0, 2, 1]);
    });

    test("LiftPlanPoint keeps the dropped coordinate (height for a top-down plan)", () => {
        const p = LiftPlanPoint(V2(4, 5), V3(1, 2.5, 3));
        expect([p.x, p.y, p.z]).toEqual([4, 2.5, 5]);
    });

    test("moving a node by a lifted delta moves its projected position by the plan delta", () => {
        const start = V3(1, 0.5, -1);
        const planDelta = V2(0.25, 0.75);
        const moved = start.plus(LiftPlanDelta(planDelta));
        const before = ProjectPointToPlan(start);
        const after = ProjectPointToPlan(moved);
        expect(after.x - before.x).toBeCloseTo(planDelta.x, 10);
        expect(after.y - before.y).toBeCloseTo(planDelta.y, 10);
    });
});
