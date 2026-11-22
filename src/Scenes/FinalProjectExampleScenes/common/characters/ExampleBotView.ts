import {AGLNodeView, ALabel, ATriangleMeshGraphic} from "../../../../anigraph";
import {ExampleBotModel} from "./ExampleBotModel";

/**
 * Draws an {@link ExampleBotModel}: one triangle-mesh graphic made from the model's vertices and material.
 *
 * A view has two jobs: `init` creates its graphics (Three.js objects) once, and `update` makes them match the model
 * whenever the model signals a change. Moving the model (editing its transform) is handled by the base class, so
 * `update` only matters when the geometry changes.
 */
@ALabel("fpexamples.common.ExampleBotView")
export class ExampleBotView extends AGLNodeView {
    meshGraphic!: ATriangleMeshGraphic;

    /** The model, typed as an {@link ExampleBotModel}. */
    get model(): ExampleBotModel {
        return this._model as ExampleBotModel;
    }

    init(): void {
        // `mainMaterial` is the model's material.
        this.meshGraphic = new ATriangleMeshGraphic(this.model.verts, this.mainMaterial.threejs);
        // Registering the graphic lets the view dispose of it later; adding it puts it in the Three.js scene.
        this.registerAndAddGraphic(this.meshGraphic);
        this.setTransform(this.model.transform);
    }

    update(): void {
        this.meshGraphic.setVerts(this.model.verts);
        this.setTransform(this.model.transform);
    }
}
