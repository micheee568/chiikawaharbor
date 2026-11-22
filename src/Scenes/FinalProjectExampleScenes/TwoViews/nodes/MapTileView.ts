import {AGLNodeView, ALabel, ATriangleMeshGraphic, V3, VertexArray3D} from "../../../../anigraph";
import {ExampleCirclingBotModel} from "../../common";

/**
 * A second way to draw a {@link ExampleCirclingBotModel}: as a flat tile, a bit wider than the bot, lying on the ground. The
 * map's scene view uses this class for bots, while the main scene view uses the ordinary box view. One model, two
 * views: each scene view creates its own view object for every node, from its own model→view specs.
 *
 * The tile uses the bot's own material (`mainMaterial`), so it shows the same texture.
 */
@ALabel("fpexamples.twoviews.MapTileView")
export class MapTileView extends AGLNodeView {
    tileGraphic!: ATriangleMeshGraphic;

    get model(): ExampleCirclingBotModel {
        return this._model as ExampleCirclingBotModel;
    }

    /** The tile's geometry: a thin box 1.6 times as wide as the bot. */
    makeTileVerts() {
        const s = 0.8 * this.model.size;
        return VertexArray3D.Box3D(V3(-s, -s, 0), V3(s, s, 0.05));
    }

    init(): void {
        this.tileGraphic = new ATriangleMeshGraphic(this.makeTileVerts(), this.mainMaterial.threejs);
        this.registerAndAddGraphic(this.tileGraphic);
        this.setTransform(this.model.transform);
    }

    update(): void {
        this.tileGraphic.setVerts(this.makeTileVerts());
        this.setTransform(this.model.transform);
    }
}
