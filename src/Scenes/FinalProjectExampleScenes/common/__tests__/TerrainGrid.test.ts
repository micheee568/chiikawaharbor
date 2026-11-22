/**
 * Tests for the terrain's nearest-neighbor texel lookup (`common/terrain/TerrainGrid.ts`). The terrain's vertex shader
 * uses the same mapping, so these pin down that a character's height matches the vertex drawn under it.
 */
import {NearestTerrainTexel, TerrainPointForTexel} from "../terrain/TerrainGrid";

describe("NearestTerrainTexel", () => {
    // A 20 x 10 terrain with 4 x 2 segments: a 5 x 3 height map, vertices every 5 units.
    const W = 20, H = 10, NX = 5, NY = 3;

    test("the corners and center map to the corner and center texels", () => {
        expect(NearestTerrainTexel(-10, -5, W, H, NX, NY)).toEqual([0, 0]);
        expect(NearestTerrainTexel(10, 5, W, H, NX, NY)).toEqual([4, 2]);
        expect(NearestTerrainTexel(0, 0, W, H, NX, NY)).toEqual([2, 1]);
    });

    test("row 0 is the bottom edge (y = -height/2) and column 0 the left edge", () => {
        expect(NearestTerrainTexel(-10, 5, W, H, NX, NY)).toEqual([0, 2]);
        expect(NearestTerrainTexel(10, -5, W, H, NX, NY)).toEqual([4, 0]);
    });

    test("points round to the nearest vertex", () => {
        expect(NearestTerrainTexel(2.4, 0, W, H, NX, NY)).toEqual([2, 1]); // nearer x = 0
        expect(NearestTerrainTexel(2.6, 0, W, H, NX, NY)).toEqual([3, 1]); // nearer x = 5
    });

    test("points off the terrain clamp to its edge", () => {
        expect(NearestTerrainTexel(-100, 100, W, H, NX, NY)).toEqual([0, 2]);
    });

    test("TerrainPointForTexel is its inverse at the vertices", () => {
        for (let i = 0; i < NX; i++) {
            for (let j = 0; j < NY; j++) {
                const [x, y] = TerrainPointForTexel(i, j, W, H, NX, NY);
                expect(NearestTerrainTexel(x, y, W, H, NX, NY)).toEqual([i, j]);
            }
        }
        expect(TerrainPointForTexel(0, 0, W, H, NX, NY)).toEqual([-10, -5]);
        expect(TerrainPointForTexel(4, 2, W, H, NX, NY)).toEqual([10, 5]);
    });
});
