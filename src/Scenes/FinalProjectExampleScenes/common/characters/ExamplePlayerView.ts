import {AGLNodeView, ALabel, ATriangleMeshGraphic, V3, VertexArray3D} from "../../../../anigraph";
import {ExamplePlayerModel} from "./ExamplePlayerModel";

/**
 * Draws an {@link ExamplePlayerModel}: a box body and a small box "hat" near its front (+x) edge, both with the
 * model's material. Unlike {@link ExampleBotView}, this view builds the geometry itself, from the model's `size`, and
 * rebuilds it when `size` changes.
 */
@ALabel("fpexamples.common.ExamplePlayerView")
export class ExamplePlayerView extends AGLNodeView {
    bodyGraphic!: ATriangleMeshGraphic;
    hatGraphic!: ATriangleMeshGraphic;

    get model(): ExamplePlayerModel {
        return this._model as ExamplePlayerModel;
    }

    /** The body: a box sitting on z = 0. */
    bodyVerts(): VertexArray3D {
        const s = this.model.size;
        return VertexArray3D.Box3D(V3(-0.5, -0.5, 0).times(s), V3(0.5, 0.5, 0.8).times(s));
    }

    /** The hat: a small box on top, toward the front, so you can tell which way the player faces. */
    hatVerts(): VertexArray3D {
        const s = this.model.size;
        return VertexArray3D.Box3D(V3(0.15, -0.12, 0.8).times(s), V3(0.4, 0.12, 1.05).times(s));
    }

    init(): void {
        this.bodyGraphic = new ATriangleMeshGraphic(this.bodyVerts(), this.mainMaterial.threejs);
        this.hatGraphic = new ATriangleMeshGraphic(this.hatVerts(), this.mainMaterial.threejs);
        this.registerAndAddGraphic(this.bodyGraphic);
        this.registerAndAddGraphic(this.hatGraphic);
        this.setTransform(this.model.transform);
    }

    /** Called when an `@AObjectState` of the model (here `size`) changes: rebuild the geometry. */
    update(): void {
        this.bodyGraphic.setVerts(this.bodyVerts());
        this.hatGraphic.setVerts(this.hatVerts());
        this.setTransform(this.model.transform);
    }
}
