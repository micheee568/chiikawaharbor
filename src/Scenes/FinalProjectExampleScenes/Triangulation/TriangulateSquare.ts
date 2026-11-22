import cdt2d from "cdt2d";

/**
 * # Triangulating a square with cdt2d
 *
 * This file is plain math, with no engine classes, so it is easy to read and to test on its own
 * (`__tests__/TriangulateSquare.test.ts`). The node in `nodes/TriangulatedSquareModel.ts` turns its result into a mesh.
 *
 * [cdt2d](https://github.com/mikolalysenko/cdt2d) computes a *constrained Delaunay triangulation*: it connects 2D
 * points into triangles that are as close to equilateral as it can make them (Delaunay), while keeping every edge you
 * ask for (the constraints). Here the constraints are the square's four sides, so no triangle crosses the boundary.
 * (For a convex shape like a square, the sides would be edges anyway; constraints matter for shapes with dents or
 * holes, and for edges you need inside a shape. Passing them here shows how.)
 */

/** The result of {@link TriangulateSquare}. */
export interface SquareTriangulation {
    /**
     * Every point, as `[x, y]`: the square's 4 corners first (counterclockwise from the bottom left), then the random
     * points.
     */
    points: [number, number][];
    /** The triangles, each as three indices into `points`. */
    triangles: [number, number, number][];
}

/**
 * Picks `count` random points strictly inside a square that is `size` wide and centered on the origin.
 *
 * The points stay a small `margin` away from the sides. cdt2d assumes no point lies *on* a constraint edge (a
 * "T-junction"), and `Math.random()` can return exactly 0, which would put a point right on a side.
 *
 * @param count How many points to pick.
 * @param size The width of the square.
 * @param margin How far from the sides the points must stay, as a fraction of `size`.
 */
export function RandomPointsInSquare(count: number, size: number, margin: number = 0.01): [number, number][] {
    const points: [number, number][] = [];
    const span = 1 - 2 * margin; // the fraction of the width the points can fill
    for (let i = 0; i < count; i++) {
        // A random number in [margin, 1 - margin), then moved and scaled so the square is centered on the origin.
        const x = (margin + span * Math.random() - 0.5) * size;
        const y = (margin + span * Math.random() - 0.5) * size;
        points.push([x, y]);
    }
    return points;
}

/**
 * Triangulates a square that is `size` wide and centered on the origin, together with some points inside it.
 *
 * The input to cdt2d is:
 * - **points**: the square's 4 corners (indices 0 to 3), followed by the interior points (indices 4 and up);
 * - **edges**: the square's 4 sides, as pairs of corner indices. These are the constraints;
 * - **options**: `{exterior: false}`, which drops any triangle outside the boundary the constraint edges make. (The
 *   square is convex, so there are none here, but the option matters for shapes with dents or holes.)
 *
 * For n points inside a convex boundary with h corners, every triangulation has exactly 2n + h − 2 triangles: 202
 * for 100 points in a square.
 *
 * @param size The width of the square.
 * @param interiorPoints Points strictly inside the square (see {@link RandomPointsInSquare}). None may repeat.
 */
export function TriangulateSquare(size: number, interiorPoints: [number, number][]): SquareTriangulation {
    const h = size / 2;
    const corners: [number, number][] = [[-h, -h], [h, -h], [h, h], [-h, h]];
    const points = corners.concat(interiorPoints);

    // The four sides of the square, as pairs of indices into `points`: bottom, right, top, left.
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0]];

    const triangles = cdt2d(points, edges, {exterior: false});
    return {points, triangles};
}
