import {ALabel} from "../../../../anigraph";
import {ATerrainView3D} from "../../../../anigraph/starter/nodes/terrain";
import {ExampleTerrainModel} from "./ExampleTerrainModel";

/**
 * Draws an {@link ExampleTerrainModel}. The engine's `ATerrainView3D` already does the work: it creates a subdivided
 * plane with the model's size and segment counts, drawn with the model's material. The heights come from the
 * material's height map, in the vertex shader, so the view never has to rebuild geometry when heights change.
 */
@ALabel("fpexamples.common.ExampleTerrainView")
export class ExampleTerrainView extends ATerrainView3D {
    get model(): ExampleTerrainModel {
        return this._model as ExampleTerrainModel;
    }
}
