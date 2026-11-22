import {AGLNodeView, ALabel, ATriangleMeshGraphic} from "../../../../anigraph";
import {LevelPieceModel} from "./LevelPieceModel";

/**
 * Draws any {@link LevelPieceModel}: one triangle mesh made from the model's vertices and material. Views are never
 * saved: loading a level makes new models, and the scene's model→view specs make their views, just as for pieces you
 * place by clicking.
 */
@ALabel("fpexamples.saveandload.LevelPieceView")
export class LevelPieceView extends AGLNodeView {
    meshGraphic!: ATriangleMeshGraphic;

    get model(): LevelPieceModel {
        return this._model as LevelPieceModel;
    }

    init(): void {
        this.meshGraphic = new ATriangleMeshGraphic(this.model.verts, this.mainMaterial.threejs);
        this.registerAndAddGraphic(this.meshGraphic);
        this.setTransform(this.model.transform);
    }

    update(): void {
        this.meshGraphic.setVerts(this.model.verts);
        this.setTransform(this.model.transform);
    }
}
