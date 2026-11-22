import {
    ANodeModel3D,
    ASerializable,
    ASerializableField,
    AShaderMaterial,
    NodeTransform3D,
    Quaternion,
    V3,
    Vec3,
    VertexArray3D,
} from "../../../../anigraph";

/**
 * # A piece of the level: a box with a material
 *
 * The base class for everything you can place in this scene. It shows how to make a node class that can be **saved
 * and loaded**:
 *
 * 1. **An `@ASerializable` name** (a unique string, like the one on this class). Saving writes this name into the file next to each piece's data, and
 *    loading looks the name up to know which class to rebuild. Every class you save needs its *own* name, subclasses
 *    included (see `LevelBotModel`): a subclass without one isn't recognized, so it would be saved as a plain object
 *    and come back as one. The name ends up in saved files, so once you have files you care about, don't rename it.
 *
 * 2. **Saved fields.** A node model saves its state fields (`@AObjectState`, which includes its transform, its
 *    visibility and its `uid`), plus any plain field you mark with `@ASerializableField`. Here that's `size` and
 *    `pieceMaterial`. Everything else isn't saved: not the geometry (`verts`), and not the node's current material.
 *
 * 3. **Rebuild what isn't saved.** Instead of saving the box's vertices, we save the numbers they're made from
 *    (`size`), and rebuild the geometry when loading: `fromJSON` (which the loader calls to make each piece) first does
 *    the default thing (a new piece with every saved field assigned), then calls `build()`. Save the recipe, not the
 *    result: files stay small, and a better `makeVerts` later improves old levels too.
 *
 * A piece's origin is the center of its bottom face, so a position on the ground puts it on the ground.
 */
@ASerializable("fpexamples.saveandload.LevelPieceModel")
export class LevelPieceModel extends ANodeModel3D {
    /** Saved: the piece's size in world units. Its geometry is rebuilt from it after loading. */
    @ASerializableField size: number = 1;

    /**
     * Saved: the piece's material. A material is saved as the *name* of its shader model plus its own uniform values
     * and textures (each texture as its name and file path), not as the shader itself. When several pieces share one
     * material, the file stores it once and the others refer to it, so after loading they share it again.
     */
    @ASerializableField pieceMaterial?: AShaderMaterial;

    /**
     * Creates a piece of this class (`LevelBotModel.Create(...)` makes a bot, and so on).
     * @param material its material; pass the same material to several pieces to share it
     * @param size its size, in world units
     */
    static Create(material: AShaderMaterial, size: number = 1) {
        const piece = new this();
        piece.size = size;
        piece.pieceMaterial = material;
        piece.build();
        return piece;
    }

    /**
     * Called by the loader with the saved data for one piece. `super.fromJSON` makes a new piece and assigns every
     * saved field (transform, `size`, `pieceMaterial`, ...); then we rebuild what wasn't saved.
     */
    static fromJSON(data: { [name: string]: any }) {
        const piece = super.fromJSON(data) as LevelPieceModel;
        piece.build();
        return piece;
    }

    /** The piece's geometry, made from `size`. Subclasses change the shape by overriding this. */
    makeVerts(): VertexArray3D {
        // A cube of edge `size`, standing on z = 0.
        return VertexArray3D.Box3D(V3(-0.5, -0.5, 0).times(this.size), V3(0.5, 0.5, 1).times(this.size));
    }

    /**
     * Makes the geometry from the saved fields, and uses the saved material.
     *
     * Careful: `setMaterial` releases the material a node had before. That's fine here (a new piece has none, and
     * setting the same material again does nothing), but never give a piece a different material while other pieces
     * still share its old one.
     */
    build() {
        this.setVerts(this.makeVerts());
        if (this.pieceMaterial) {
            this.setMaterial(this.pieceMaterial);
        }
    }

    /**
     * Puts the piece at ground point `position`, turned `heading` radians counterclockwise about the z axis. The
     * transform is state, so it's saved.
     */
    placeAt(position: Vec3, heading: number = 0) {
        this.setTransform(new NodeTransform3D(position.clone(), Quaternion.RotationZ(heading)));
    }
}
