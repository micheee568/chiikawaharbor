/**
 * Tests for `ATerrainModel3D`'s optional height range: `heightForMapValue` maps height-map values the way the terrain
 * shader does, and `setHeightRange` stores the range and turns the shader's mapping on.
 */
// Import order matters: see the note in scene/__tests__/RenderMatrix.test.ts.
import {AMeshModel2D} from "../../../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {ATerrainModel3D} from "../ATerrainModel3D";
import {Vec2} from "../../../../math";

new AMeshModel2D(); // priming reference only.

class FlatTerrain extends ATerrainModel3D {
    getTerrainHeightAtPoint(xy: Vec2): number {
        return this.heightForMapValue(0);
    }
}

describe("ATerrainModel3D height range", () => {
    test("defaults to [0, 1], so map values are used as heights", () => {
        const t = new FlatTerrain();
        expect(t.heightRange).toEqual([0, 1]);
        expect(t.heightForMapValue(0.25)).toBeCloseTo(0.25);
    });

    test("heightForMapValue maps 0 to min and 1 to max, linearly", () => {
        const t = new FlatTerrain();
        t.setHeightRange(-2, 6);
        expect(t.heightForMapValue(0)).toBeCloseTo(-2);
        expect(t.heightForMapValue(1)).toBeCloseTo(6);
        expect(t.heightForMapValue(0.5)).toBeCloseTo(2);
        expect(t.getTerrainHeightAtPoint(new Vec2(0, 0))).toBeCloseTo(-2);
    });

    test("setHeightRange passes the range to the material and turns the shader mapping on", () => {
        const t = new FlatTerrain();
        const setUniform = jest.fn();
        (t as any)._material = {setUniform};
        t.setHeightRange(1, 3);
        const calls = Object.fromEntries(setUniform.mock.calls.map((c: any[]) => [c[0], c.slice(1)]));
        expect(calls["heightRange"][0]).toBeInstanceOf(Vec2);
        expect([calls["heightRange"][0].x, calls["heightRange"][0].y]).toEqual([1, 3]);
        expect(calls["heightRangeProvided"]).toEqual([true, "bool"]);
    });

    test("setHeightRange before a material exists just stores the range", () => {
        const t = new FlatTerrain();
        expect(() => t.setHeightRange(0, 10)).not.toThrow();
        expect(t.heightRange).toEqual([0, 10]);
    });
});
