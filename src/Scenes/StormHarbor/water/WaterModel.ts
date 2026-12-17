import {AMeshModel3D, AShaderMaterial, ASerializable, V3, VertexArray3D} from "../../../anigraph";
import {WATER_LEVEL} from "../StormHarborConstants";

@ASerializable("WaterModel")
export class WaterModel extends AMeshModel3D {

    static CreateWater(halfSize: number, segments: number, material: AShaderMaterial): WaterModel {
        const water = new WaterModel();
        water.setMaterial(material);
        water.setVerts(VertexArray3D.IndexedGrid(2 * halfSize, 2 * halfSize, segments, segments));
        water.prsa.position = V3(0, 0, WATER_LEVEL);
        return water;
    }
}
