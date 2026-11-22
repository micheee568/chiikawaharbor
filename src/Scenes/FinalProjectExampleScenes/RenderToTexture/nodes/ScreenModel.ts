import {AMeshModel3D, AShaderMaterial, AShaderModel, ASerializable, ATexture, V2, V3, VertexArray3D} from "../../../../anigraph";

/**
 * # A flat screen that shows a texture
 *
 * A rectangle standing upright on the ground (in the xz plane, facing −y), with texture coordinates running from
 * (0, 0) at its bottom-left corner to (1, 1) at its top-right corner. Its material is the unlit `examplescreen`
 * shader (`public/shaders/examplescreen/`), which draws the texture set with {@link setPicture} at those coordinates.
 *
 * The scene shows a render target's texture on it, so the screen works like a TV showing a camera's picture. Because
 * the coordinates are fixed on the rectangle, the picture is the same whichever way you look at the screen.
 *
 * It extends the engine's `AMeshModel3D` (a mesh with a material) and has its own `@ASerializable` name, so the
 * controller registers a view for it: the engine's `ATriangleMeshView`.
 */
@ASerializable("fpexamples.rendertotexture.ScreenModel")
export class ScreenModel extends AMeshModel3D {
    /** The shader model for screens, loaded once by {@link LoadShaderModel}. */
    static ShaderModel: AShaderModel;

    /** Loads the `examplescreen` shader. Call it from the scene model's `PreloadAssets`. */
    static async LoadShaderModel() {
        if (this.ShaderModel === undefined) {
            this.ShaderModel = await AShaderModel.CreateModel("examplescreen");
        }
    }

    /**
     * Creates a screen `width` wide and `height` tall whose bottom edge is `bottom` above its origin.
     * Use the same width-to-height ratio as the picture you show on it, or the picture will look stretched.
     */
    static CreateScreen(width: number, height: number, bottom: number = 0): ScreenModel {
        const screen = new ScreenModel();
        const w = width / 2;
        // Positions and texture coordinates (no normals: the shader is unlit).
        const verts = VertexArray3D.CreateForRendering(false, true);
        verts.addVertex(V3(-w, 0, bottom), undefined, V2(0, 0));          // bottom left
        verts.addVertex(V3(w, 0, bottom), undefined, V2(1, 0));           // bottom right
        verts.addVertex(V3(w, 0, bottom + height), undefined, V2(1, 1));  // top right
        verts.addVertex(V3(-w, 0, bottom + height), undefined, V2(0, 1)); // top left
        // Two triangles, counterclockwise when seen from −y (the front).
        verts.addTriangleIndices(0, 1, 2);
        verts.addTriangleIndices(0, 2, 3);
        screen.setVerts(verts);
        const material = ScreenModel.ShaderModel.CreateMaterial();
        material.setUniform("showUVs", false);
        screen.setMaterial(material);
        return screen;
    }

    get screenMaterial(): AShaderMaterial {
        return this.material as AShaderMaterial;
    }

    /** Shows `texture` on the screen (the shader reads it as `pictureMap`). */
    setPicture(texture: ATexture | undefined) {
        this.screenMaterial.setTexture("picture", texture);
    }

    /** Shows the texture coordinates as colors (red = u, green = v) instead of the picture. */
    setShowUVs(show: boolean) {
        this.screenMaterial.setUniform("showUVs", show);
    }
}
