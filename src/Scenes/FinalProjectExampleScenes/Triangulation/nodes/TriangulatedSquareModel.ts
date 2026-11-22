import {AMeshModel3D, ASerializable, AssetManager, Color, V3, VertexArray3D} from "../../../../anigraph";
import {RandomPointsInSquare, TriangulateSquare} from "../TriangulateSquare";

/**
 * # A triangulated square, drawn as a wireframe
 *
 * A square lying flat on the ground (the xy plane, z up), filled with random points and split into triangles by
 * cdt2d (see `../TriangulateSquare.ts`). {@link resample} picks new points and rebuilds the triangles.
 *
 * The triangles go into an ordinary mesh: one vertex per 2D point (with z = 0) and one triangle per cdt2d triangle.
 * The *material* makes it a wireframe: `material.wireframe = true` tells three.js to draw each triangle's edges as
 * lines instead of filling it.
 *
 * It extends `AMeshModel3D` and has its own `@ASerializable` name, so the controller registers a view for it: the
 * engine's `ATriangleMeshView`.
 */
@ASerializable("fpexamples.triangulation.TriangulatedSquareModel")
export class TriangulatedSquareModel extends AMeshModel3D {
    /** The width of the square. */
    size: number = 4;
    /** How many random points go inside the square. */
    pointCount: number = 100;
    /** The color of the lines. */
    color: Color = Color.FromString("#66ddff");

    /**
     * Creates a square `size` wide with `pointCount` random points inside it, triangulated and drawn as a wireframe.
     */
    static CreateSquare(size: number, pointCount: number, color?: Color): TriangulatedSquareModel {
        const square = new TriangulatedSquareModel();
        square.size = size;
        square.pointCount = pointCount;
        if (color) {
            square.color = color.clone();
        }

        // The engine's `rgba` shader (loaded by default) draws each vertex's color as is, with no lighting, so the
        // lines look the same from every side and the scene needs no light. `wireframe` is a setting of the material:
        // the same mesh with `wireframe = false` would be drawn as filled triangles.
        const material = AssetManager.CreateShaderMaterial("rgba");
        material.wireframe = true;
        square.setMaterial(material);

        square.resample();
        return square;
    }

    /** Picks new random points, triangulates them with the square's corners and sides, and rebuilds the mesh. */
    resample() {
        const {points, triangles} = TriangulateSquare(this.size, RandomPointsInSquare(this.pointCount, this.size));

        // Normals and colors, no texture coordinates. (The `rgba` shader only uses the colors, but its vertex shader
        // reads a normal too.)
        const verts = VertexArray3D.CreateForRendering(true, false, true);
        const up = V3(0, 0, 1);
        for (const [x, y] of points) {
            // A 2D point (x, y) becomes the 3D point (x, y, 0) on the ground.
            verts.addVertex(V3(x, y, 0), up, undefined, this.color);
        }
        for (const [a, b, c] of triangles) {
            // cdt2d's indices refer to `points`, and vertex i above is points[i], so they can be used directly.
            verts.addTriangleIndices(a, b, c);
        }
        // `setVerts` tells the view to rebuild its geometry.
        this.setVerts(verts);
    }
}
