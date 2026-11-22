import {AMeshModel3D, ASerializable, ATextStyle, ATextTexture, V2, V3, VertexArray3D} from "../../../../anigraph";

/** Where a {@link HUDTextModel}'s position is on its box. */
export type HUDTextAnchor = "bottom-left" | "center" | "bottom-center";

/**
 * # A line of text for the HUD
 *
 * A rectangle showing an {@link ATextTexture}: a texture the engine draws text into (with the browser's own font
 * rendering, sharp on high-resolution screens). The rectangle is sized in **pixels**, because the HUD graph is drawn
 * through a pixel-overlay camera where one world unit is one CSS pixel (see the scene model).
 *
 * The texture has a fixed size (`fixedSize`), so the rectangle never has to change shape when the text changes; text
 * too long for the box is cut off. `setText` only redraws the texture when the text actually changes, so calling it
 * every frame with the same string costs nothing.
 *
 * The material is the texture's own (`createMaterial()`), which blends the text's soft edges correctly. It doesn't
 * write depth, so things in the HUD draw in the order they were added.
 *
 * It extends `AMeshModel3D` and has its own `@ASerializable` name, so the controller registers a view for it: the
 * engine's `ATriangleMeshView`.
 */
@ASerializable("fpexamples.hudandtext.HUDTextModel")
export class HUDTextModel extends AMeshModel3D {
    /** The texture the text is drawn into. */
    texture!: ATextTexture;

    /**
     * Creates a text box.
     * @param text the text
     * @param widthPx width of the box, in CSS pixels
     * @param heightPx height of the box, in CSS pixels
     * @param style font, size, color, alignment, background, ... (see `ATextStyle`)
     * @param anchor which point of the box `placeAt` puts at the given position
     */
    static CreateText(text: string, widthPx: number, heightPx: number, style: Partial<ATextStyle>, anchor: HUDTextAnchor = "bottom-left") {
        const model = new HUDTextModel();
        model.texture = new ATextTexture(text, {...style, fixedSize: [widthPx, heightPx]});

        // The rectangle, with texture coordinates (0, 0) at its bottom left and (1, 1) at its top right, offset so
        // that the anchor point is at the node's origin.
        const x0 = anchor === "bottom-left" ? 0 : -widthPx / 2;
        const y0 = anchor === "center" ? -heightPx / 2 : 0;
        const verts = VertexArray3D.CreateForRendering(false, true);
        verts.addVertex(V3(x0, y0, 0), undefined, V2(0, 0));
        verts.addVertex(V3(x0 + widthPx, y0, 0), undefined, V2(1, 0));
        verts.addVertex(V3(x0 + widthPx, y0 + heightPx, 0), undefined, V2(1, 1));
        verts.addVertex(V3(x0, y0 + heightPx, 0), undefined, V2(0, 1));
        verts.addTriangleIndices(0, 1, 2);
        verts.addTriangleIndices(0, 2, 3);
        model.setVerts(verts);
        model.setMaterial(model.texture.createMaterial());
        return model;
    }

    /** Changes the text (the texture is redrawn only if it changed). */
    setText(text: string) {
        this.texture.setText(text);
    }

    /** Puts the anchor point at pixel `(x, y)`, measured from the canvas's bottom-left corner. */
    placeAt(x: number, y: number) {
        // Whole pixels keep the text sharp.
        this.prsa.position = V3(Math.round(x), Math.round(y), 0);
    }
}
