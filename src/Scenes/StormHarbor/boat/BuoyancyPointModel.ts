import {ASerializable, AShaderMaterial, VertexArray3D, V3} from "../../../anigraph";
import {AMeshModel3D} from "../../../anigraph/scene";

@ASerializable("BuoyancyPointModel")
export class BuoyancyPointModel extends AMeshModel3D {

    static CreateMarker(material: AShaderMaterial): BuoyancyPointModel {
        const marker = new BuoyancyPointModel(
            VertexArray3D.Sphere(0.12, 12, 8)
        );

        marker.setMaterial(material);
        marker.prsa.position = V3(0, 0, 0);

        return marker;
    }
}