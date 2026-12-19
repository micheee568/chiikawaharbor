import {AMeshModel3D, AShaderMaterial, ASerializable, Quaternion, Vec3, VertexArray3D} from "../../../anigraph";

//stretch unit sphere for characters
@ASerializable("CharacterPartModel")
export class CharacterPartModel extends AMeshModel3D {

    static Ellipsoid(radii: Vec3, material: AShaderMaterial, position: Vec3,
                     rotation?: Quaternion, pivot?: Vec3): CharacterPartModel {
        const part = new CharacterPartModel();
        part.setMaterial(material);
        part.setVerts(VertexArray3D.Sphere(1, 24, 12));
        part.prsa.position = position;
        part.prsa.scale = radii;
        if (rotation) {
            part.prsa.rotation = rotation;
        }
        if (pivot) {
            part.prsa.anchor = pivot;
        }
        return part;
    }
}
