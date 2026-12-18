import {V3, Vec3} from "../../../../anigraph";
import {reflectDirectionAcrossWater, reflectedCameraPose, reflectPointAcrossWater} from "../Reflection";

function expectVecClose(a: Vec3, b: Vec3) {
    expect(a.x).toBeCloseTo(b.x, 9);
    expect(a.y).toBeCloseTo(b.y, 9);
    expect(a.z).toBeCloseTo(b.z, 9);
}

describe("Reflection", () => {
    test("reflecting a point twice returns it", () => {
        for (const level of [0, 1.5, -2]) {
            const p = V3(3, -4, 7.5);
            expectVecClose(reflectPointAcrossWater(reflectPointAcrossWater(p, level), level), p);
        }
    });

    test("eye (1, 2, 5) reflects to (1, 2, -5) at level 0", () => {
        expectVecClose(reflectPointAcrossWater(V3(1, 2, 5), 0), V3(1, 2, -5));
    });

    test("points on the water plane do not move for any level", () => {
        expectVecClose(reflectPointAcrossWater(V3(4, 5, 1.5), 1.5), V3(4, 5, 1.5));
    });

    test("directions only flip z", () => {
        expectVecClose(reflectDirectionAcrossWater(V3(1, -2, 3)), V3(1, -2, -3));
    });

    test("E', P and Q are collinear, where P is where E to reflect(Q) crosses the water", () => {
        const E = V3(2, -20, 6);
        const Q = V3(-3, 8, 4);
        const Qr = reflectPointAcrossWater(Q);
        // P = E + s (Qr - E) with z = 0
        const s = E.z / (E.z - Qr.z);
        const P = E.plus(Qr.minus(E).times(s));
        expect(P.z).toBeCloseTo(0, 9);
        const Er = reflectPointAcrossWater(E);
        const cross = P.minus(Er).cross(Q.minus(Er));
        expect(cross.L2()).toBeCloseTo(0, 9);
    });

    test("reflected camera sits at the reflected eye and looks along the reflected forward", () => {
        const eye = V3(0, -20, 6);
        const forward = V3(0, 20, -5).getNormalized();
        const pose = reflectedCameraPose(eye, forward, V3(0, 0, 1));
        expectVecClose(pose.getPosition(), V3(0, -20, -6));
        const lookDir = pose._getQuaternionRotation().getLocalZ().times(-1);
        expectVecClose(lookDir, reflectDirectionAcrossWater(forward));
    });
});
