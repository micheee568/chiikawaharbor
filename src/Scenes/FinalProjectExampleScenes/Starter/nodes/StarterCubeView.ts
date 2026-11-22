import {AGLNodeView, ALabel, ATriangleMeshGraphic, V2, V3, Vec3, VertexArray3D} from "../../../../anigraph";
import {StarterCubeModel} from "./StarterCubeModel";

/**
 * # The view for {@link StarterCubeModel}
 *
 * A view turns a model into things the renderer can draw ("graphics"). It has two jobs:
 * - `init()` runs once, when the model is added to the scene: create the graphics.
 * - `update()` runs whenever one of the model's `@AObjectState` fields changes: make the graphics match.
 *
 * Moving the model (editing its transform) is handled for you; you don't have to copy the transform here.
 * Every view class needs an `@ALabel`.
 */
@ALabel("fpexamples.starter.StarterCubeView")
export class StarterCubeView extends AGLNodeView {
    cubeGraphic!: ATriangleMeshGraphic;

    /** The model, typed as a {@link StarterCubeModel}. */
    get model(): StarterCubeModel {
        return this._model as StarterCubeModel;
    }

    /**
     * Builds a cube centered on the node's origin, one face at a time, with normals (for lighting) and texture
     * coordinates that put the picture upright on every side face. It is written out to show how geometry is built:
     * `VertexArray3D.Box3D(min, max)` makes the same box in one call, and you can use that instead.
     */
    cubeVerts(): VertexArray3D {
        const h = this.model.size / 2;
        // A vertex array with normals and texture coordinates (and no per-vertex colors).
        const verts = VertexArray3D.CreateForRendering(true, true);

        /**
         * Adds one square face. `normal` points out of the cube; `right` and `up` are the directions of the picture's
         * x and y axes on that face. Corners are added counterclockwise as seen from outside (`right` × `up` =
         * `normal`), which is the side three.js draws.
         */
        const addFace = (normal: Vec3, right: Vec3, up: Vec3) => {
            const start = verts.nVerts;
            const center = normal.times(h);
            const corner = (sx: number, sy: number) => center.plus(right.times(sx * h)).plus(up.times(sy * h));
            // addVertex(position, normal, texture coordinate). Texture coordinate (0,0) is the picture's bottom left.
            verts.addVertex(corner(-1, -1), normal, V2(0, 0));
            verts.addVertex(corner(1, -1), normal, V2(1, 0));
            verts.addVertex(corner(1, 1), normal, V2(1, 1));
            verts.addVertex(corner(-1, 1), normal, V2(0, 1));
            // Two triangles, by vertex index.
            verts.addTriangleIndices(start, start + 1, start + 2);
            verts.addTriangleIndices(start, start + 2, start + 3);
        };

        // The four sides, with the picture's "up" along +z...
        addFace(V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1));
        addFace(V3(0, 1, 0), V3(-1, 0, 0), V3(0, 0, 1));
        addFace(V3(-1, 0, 0), V3(0, -1, 0), V3(0, 0, 1));
        addFace(V3(0, -1, 0), V3(1, 0, 0), V3(0, 0, 1));
        // ...then the top and bottom.
        addFace(V3(0, 0, 1), V3(1, 0, 0), V3(0, 1, 0));
        addFace(V3(0, 0, -1), V3(1, 0, 0), V3(0, -1, 0));
        return verts;
    }

    init(): void {
        // `mainMaterial` is the model's material; `.threejs` is the Three.js material inside it.
        this.cubeGraphic = new ATriangleMeshGraphic(this.cubeVerts(), this.mainMaterial.threejs);
        // Register the graphic (so it is disposed with the view) and add it to this view's part of the scene.
        this.registerAndAddGraphic(this.cubeGraphic);
    }

    update(): void {
        // `size` changed: rebuild the geometry.
        this.cubeGraphic.setVerts(this.cubeVerts());
    }
}
