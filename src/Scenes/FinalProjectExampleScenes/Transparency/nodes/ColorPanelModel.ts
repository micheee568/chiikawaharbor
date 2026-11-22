import {AMaterial, AMeshModel3D, ASerializable, Color, V3, VertexArray3D} from "../../../../anigraph";

/**
 * # A flat, see-through colored panel
 *
 * A rectangle standing upright (in the xz plane), whose four corners all have the same RGBA color. The alpha (the A
 * in RGBA) is its opacity: 0 is invisible, 1 is opaque. The scene draws every panel with one shared material, made
 * from the engine's `rgba` shader, which outputs each pixel's interpolated vertex color, alpha included; the material
 * decides how that alpha is used (blending, depth test, depth write).
 *
 * It extends `AMeshModel3D` and has its own `@ASerializable` name, so the controller registers a view for it: the
 * engine's `ATriangleMeshView`.
 */
@ASerializable("fpexamples.transparency.ColorPanelModel")
export class ColorPanelModel extends AMeshModel3D {
    /** The panel's color; its alpha is set with {@link setAlpha}. */
    color: Color = Color.White();
    width: number = 1;
    height: number = 1;

    /**
     * Creates a panel `width` wide and `height` tall, with its bottom edge at its origin, drawn with `material`.
     */
    static CreatePanel(color: Color, width: number, height: number, material: AMaterial): ColorPanelModel {
        const panel = new ColorPanelModel();
        panel.color = color.clone();
        panel.width = width;
        panel.height = height;
        panel.setMaterial(material);
        panel.updateVerts();
        return panel;
    }

    /** Sets the panel's opacity (0 to 1) by rewriting its vertex colors. */
    setAlpha(alpha: number) {
        this.color = Color.FromRGBA(this.color.r, this.color.g, this.color.b, alpha);
        this.updateVerts();
    }

    /** Rebuilds the rectangle with the current size and color. `setVerts` tells the view to redraw it. */
    updateVerts() {
        const w = this.width / 2;
        const h = this.height;
        // Normals and colors, no texture coordinates.
        const verts = VertexArray3D.CreateForRendering(true, false, true);
        const n = V3(0, -1, 0);
        verts.addVertex(V3(-w, 0, 0), n, undefined, this.color);
        verts.addVertex(V3(w, 0, 0), n, undefined, this.color);
        verts.addVertex(V3(w, 0, h), n, undefined, this.color);
        verts.addVertex(V3(-w, 0, h), n, undefined, this.color);
        verts.addTriangleIndices(0, 1, 2);
        verts.addTriangleIndices(0, 2, 3);
        this.setVerts(verts);
    }
}
