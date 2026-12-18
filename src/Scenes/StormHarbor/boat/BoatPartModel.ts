import {ASerializable, AShaderMaterial, VertexArray3D} from "../../../anigraph";
import {AMeshModel3D} from "../../../anigraph/scene";

@ASerializable("BoatPartModel")
export class BoatPartModel extends AMeshModel3D {
    static CreatePart(verts: VertexArray3D, material: AShaderMaterial): BoatPartModel {
        const part = new BoatPartModel(verts);
        part.setMaterial(material);
        return part;
    }
}