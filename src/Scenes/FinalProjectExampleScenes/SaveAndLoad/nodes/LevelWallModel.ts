import {ASerializable, V3, VertexArray3D} from "../../../../anigraph";
import {LevelPieceModel} from "./LevelPieceModel";

/**
 * A wall segment: a stone slab `2·size` long (along its own x axis), `0.25·size` thick and `size` tall. Turn it with
 * the heading when you place it. It only changes the shape (`makeVerts`); saving and loading work the same way as for
 * every {@link LevelPieceModel}.
 */
@ASerializable("fpexamples.saveandload.LevelWallModel")
export class LevelWallModel extends LevelPieceModel {
    makeVerts(): VertexArray3D {
        const s = this.size;
        return VertexArray3D.Box3D(V3(-1, -0.125, 0).times(s), V3(1, 0.125, 1).times(s));
    }
}
