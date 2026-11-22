import {AMaterial, AMeshModel3D, ASerializable, ATextStyle, ATextTexture, V2, V3, VertexArray3D} from "../../../../anigraph";

/**
 * # A name sign that rides on a character
 *
 * A flat, upright sign in the scene (not in the HUD), sized in **world units**. The scene adds it as a **child** of a
 * bot, so it moves and turns with the bot like any other part of it: seen from the side it gets thin, and from far
 * away it gets small. (A label that always faces the camera, a billboard, would instead be turned toward the camera
 * every frame.)
 *
 * The text is an {@link ATextTexture} with a fixed size, shown with the texture's own material. The sign is two quads
 * back to back, one facing each way, with the texture flipped left to right on the back one, so the text reads
 * correctly from both sides. The material draws front faces only (the text material is double-sided by default),
 * so each side shows only its own quad.
 *
 * It extends `AMeshModel3D` and has its own `@ASerializable` name, so the controller registers a view for it: the
 * engine's `ATriangleMeshView`.
 */
@ASerializable("fpexamples.hudandtext.BotLabelModel")
export class BotLabelModel extends AMeshModel3D {
    texture!: ATextTexture;

    /**
     * Creates a sign showing `text`.
     * @param text the text
     * @param width the sign's width, in world units (its height follows the texture's shape)
     * @param bottom the height of the sign's bottom edge above the node's origin, in world units
     * @param style font, colors, ... (see `ATextStyle`)
     * @param pixelSize the text texture's size in pixels; more pixels make sharper text up close
     */
    static CreateLabel(text: string, width: number, bottom: number, style: Partial<ATextStyle>,
                       pixelSize: [number, number] = [256, 72]): BotLabelModel {
        const label = new BotLabelModel();
        label.texture = new ATextTexture(text, {...style, fixedSize: pixelSize});
        const w = width / 2;
        const h = width * pixelSize[1] / pixelSize[0];

        // The sign stands in the node's xz plane (it reads along the node's x axis, with +z up).
        const verts = VertexArray3D.CreateForRendering(false, true);
        // Front quad, facing -y (counterclockwise seen from -y).
        verts.addVertex(V3(-w, 0, bottom), undefined, V2(0, 0));
        verts.addVertex(V3(w, 0, bottom), undefined, V2(1, 0));
        verts.addVertex(V3(w, 0, bottom + h), undefined, V2(1, 1));
        verts.addVertex(V3(-w, 0, bottom + h), undefined, V2(0, 1));
        verts.addTriangleIndices(0, 1, 2);
        verts.addTriangleIndices(0, 2, 3);
        // Back quad, facing +y. Seen from +y, the sign's left end is at +x, so u runs from +x to -x.
        verts.addVertex(V3(w, 0, bottom), undefined, V2(0, 0));
        verts.addVertex(V3(-w, 0, bottom), undefined, V2(1, 0));
        verts.addVertex(V3(-w, 0, bottom + h), undefined, V2(1, 1));
        verts.addVertex(V3(w, 0, bottom + h), undefined, V2(0, 1));
        verts.addTriangleIndices(4, 5, 6);
        verts.addTriangleIndices(4, 6, 7);
        label.setVerts(verts);

        const material = label.texture.createMaterial();
        material.setRenderSide(AMaterial.GEOMETRY_SIDE.FRONT);
        label.setMaterial(material);
        return label;
    }

    /** Changes the text (the texture is redrawn only if it changed). */
    setText(text: string) {
        this.texture.setText(text);
    }
}
