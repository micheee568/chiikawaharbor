/**
 * Checks the Triangulation scene's math (`../TriangulateSquare.ts`) without a browser: the random points stay inside
 * the square, and cdt2d's triangulation of the corners plus 100 points has the expected number of triangles, uses every
 * point, keeps the square's sides as edges, and covers exactly the square's area.
 */
import {RandomPointsInSquare, TriangulateSquare} from "../TriangulateSquare";

const SIZE = 4;
const COUNT = 100;

/** The signed area of triangle (a, b, c); its absolute value is the triangle's area. */
function signedArea(a: number[], b: number[], c: number[]): number {
    return 0.5 * ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
}

describe("TriangulateSquare", () => {
    test("random points are strictly inside the square, away from its sides", () => {
        const points = RandomPointsInSquare(1000, SIZE);
        expect(points.length).toBe(1000);
        const limit = SIZE / 2 - 0.01 * SIZE + 1e-12; // the margin is 1% of the width
        for (const [x, y] of points) {
            expect(Math.abs(x)).toBeLessThanOrEqual(limit);
            expect(Math.abs(y)).toBeLessThanOrEqual(limit);
        }
    });

    test("4 corners + 100 points give 2n + h - 2 = 202 triangles that use every point", () => {
        const {points, triangles} = TriangulateSquare(SIZE, RandomPointsInSquare(COUNT, SIZE));
        expect(points.length).toBe(4 + COUNT);
        expect(triangles.length).toBe(2 * COUNT + 4 - 2);
        const used = new Set<number>();
        for (const tri of triangles) {
            for (const i of tri) {
                expect(Number.isInteger(i) && i >= 0 && i < points.length).toBe(true);
                used.add(i);
            }
        }
        expect(used.size).toBe(points.length);
    });

    test("the triangles cover the square exactly, and its four sides are edges", () => {
        const {points, triangles} = TriangulateSquare(SIZE, RandomPointsInSquare(COUNT, SIZE));
        const total = triangles.reduce((sum, [a, b, c]) => sum + Math.abs(signedArea(points[a], points[b], points[c])), 0);
        expect(total).toBeCloseTo(SIZE * SIZE, 6);

        const edgeKeys = new Set<string>();
        for (const [a, b, c] of triangles) {
            for (const [i, j] of [[a, b], [b, c], [c, a]]) edgeKeys.add(`${Math.min(i, j)}-${Math.max(i, j)}`);
        }
        for (const side of ["0-1", "1-2", "2-3", "0-3"]) {
            expect(edgeKeys.has(side)).toBe(true);
        }
    });
});
