import {AMeshModel3D, AShaderMaterial, ASerializable, Vec3, VertexArray3D} from "../../../anigraph";


@ASerializable("PropModel")
export class PropModel extends AMeshModel3D {

    //makes box with material
    static CreateBox(min: Vec3, max: Vec3, material: AShaderMaterial): PropModel {
        const prop = new PropModel();
        prop.setMaterial(material);
        prop.setVerts(VertexArray3D.Box3D(min, max));
        return prop;
    }
}
