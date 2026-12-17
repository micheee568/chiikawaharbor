import {Mat4, V3, V4, Vec3} from "../../../../anigraph";
import {axialBillboard, sphericalBillboard} from "../Billboard";

const EPS = 1e-6;

function expectVecClose(actual: Vec3, expected: Vec3) {
    expect(actual.x).toBeCloseTo(expected.x, 6);
    expect(actual.y).toBeCloseTo(expected.y, 6);
    expect(actual.z).toBeCloseTo(expected.z, 6);
}

function column(m: Mat4, i: number): Vec3 {
    const c = [m.c0, m.c1, m.c2, m.c3][i];
    return V3(c.x, c.y, c.z);
}

function expectBottomRow(m: Mat4) {
    expect([m.m30, m.m31, m.m32, m.m33]).toEqual([0, 0, 0, 1]);
}

describe("sphericalBillboard", () => {
    const position = V3(1, 2, 3);
    const right = V3(0.6, 0.8, 0);
    const up = V3(0, 0, 1);
    const m = sphericalBillboard(position, 2, right, up);

    test("maps local (1, 0, 0) to position + right * size", () => {
        const p = m.times(V4(1, 0, 0, 1));
        expectVecClose(V3(p.x, p.y, p.z), position.plus(right.times(2)));
    });

    test("bottom row is (0, 0, 0, 1)", () => expectBottomRow(m));
});

describe("axialBillboard", () => {
    const cases = [
        {position: V3(0, 0, 5), axis: V3(0.3, -0.2, -1), camera: V3(0, -20, 6)},
        {position: V3(10, 4, 2), axis: V3(0, 0, -1), camera: V3(-3, 7, 1)},
        {position: V3(-5, 3, 8), axis: V3(1, 1, -2), camera: V3(30, 0, 0)},
    ];

    for (const {position, axis, camera} of cases) {
        const m = axialBillboard(position, axis, 0.5, 0.03, camera);
        const a = column(m, 0), b = column(m, 1);

        test("y column is parallel to the axis", () => {
            expect(b.getNormalized().cross(axis.getNormalized()).L2()).toBeLessThan(EPS);
            expect(b.L2()).toBeCloseTo(0.5, 6);
        });

        test("x column is perpendicular to the axis and the to-camera vector", () => {
            expect(Math.abs(a.dot(axis))).toBeLessThan(EPS);
            expect(Math.abs(a.dot(camera.minus(position)))).toBeLessThan(EPS);
            expect(a.L2()).toBeCloseTo(0.03, 6);
        });

        test("origin maps to the position; bottom row is (0, 0, 0, 1)", () => {
            expectVecClose(column(m, 3), position);
            expectBottomRow(m);
        });
    }

    test("axis pointing straight at the camera still gives a valid quad", () => {
        const axis = V3(0, 1, 0);
        const m = axialBillboard(V3(0, 0, 0), axis, 1, 0.1, V3(0, 10, 0));
        const a = column(m, 0);
        expect(a.L2()).toBeCloseTo(0.1, 6);
        expect(Math.abs(a.dot(axis))).toBeLessThan(EPS);
        expectBottomRow(m);
    });
});
