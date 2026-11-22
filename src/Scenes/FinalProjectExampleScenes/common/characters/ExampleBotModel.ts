import {ANodeModel3D, ASerializable, ATexture, V3, Vec3, VertexArray3D} from "../../../../anigraph";
import {ExampleCharacterMaterial} from "./ExampleCharacterMaterial";

/**
 * # A box-shaped character with a texture
 *
 * The simplest kind of custom node: the **model** stores its geometry (a box, as a `VertexArray3D`) and its material,
 * and {@link ExampleBotView} draws them.
 *
 * The box's origin is the center of its *bottom* face, so setting `position.z` to the ground height puts it on the
 * ground.
 *
 * Call `await ExampleCharacterMaterial.LoadShaderModel()` in `PreloadAssets` before creating one.
 */
@ASerializable("fpexamples.common.ExampleBotModel")
export class ExampleBotModel extends ANodeModel3D {
    /** Default edge length, in world units. */
    static DEFAULT_SIZE = 0.5;

    /**
     * Creates a bot.
     * @param texture its color texture (every face of the box shows the whole texture)
     * @param size edge length, in world units
     */
    static Create(texture?: ATexture, size: number = ExampleBotModel.DEFAULT_SIZE): ExampleBotModel {
        const bot = new ExampleBotModel();
        // `Box3D(min, max)` makes an axis-aligned box from two opposite corners, with normals and texture coordinates
        // (the picture upright on each side, with +z up). It sits on z = 0, so the node's origin is at its feet.
        bot.setVerts(VertexArray3D.Box3D(V3(-0.5, -0.5, 0).times(size), V3(0.5, 0.5, 1).times(size)));
        bot.setMaterial(ExampleCharacterMaterial.Create(texture));
        return bot;
    }

    /** Moves the bot so its bottom center is at `p` (in its parent's coordinates). */
    placeAt(p: Vec3) {
        // `prsa` is the node's live transform as position, rotation, scale and anchor. Editing it redraws the views.
        this.prsa.position = p.clone();
    }
}
