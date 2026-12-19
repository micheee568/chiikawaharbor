import {AMeshModel3D, AShaderMaterial, ASerializable, Color, Mat4, Quaternion, V3, VertexArray3D} from "../../../anigraph";
import {Palette} from "../StormHarborConstants";
import {CharacterPartModel} from "./CharacterPartModel";
import {CharacterSpec} from "./CharacterSpecs";

//body of character
@ASerializable("CharacterModel")
export class CharacterModel extends AMeshModel3D {
    leftEar!: CharacterPartModel;
    rightEar!: CharacterPartModel;

    static CreateCharacter(spec: CharacterSpec, makeMaterial: (color: Color) => AShaderMaterial): CharacterModel {
        const r = spec.bodyRadii;
        const body = new CharacterModel();
        body.setMaterial(makeMaterial(spec.bodyColor));

        const verts = VertexArray3D.Sphere(1, 32, 16);
        verts.ApplyMatrix(Mat4.Scale3D(r));
        verts.ApplyMatrix(Mat4.Translation3D(0, 0, r.z));
        body.setVerts(verts);

        const black = makeMaterial(Color.FromString("#000000"));
        const white = makeMaterial(Color.FromString("#ffffff"));
        const blush = makeMaterial(spec.cheekColor);
        //no rim glow or highlight on the cheeks, those wash the pink out to white
        blush.setUniform("rimStrength", 0);
        blush.setUniform("specular", 0);
        const ink = makeMaterial(Palette.ink);
        const cream = makeMaterial(spec.earColor);
        const middle = r.z;

        //ears
        const bottom = V3(0, 0, -1);
        const earMaterial = makeMaterial(spec.earColor);
        const innerMaterial = makeMaterial(spec.innerEarColor);
        const makeEar = (side: number) => {
            const ear = CharacterPartModel.Ellipsoid(spec.earRadii, earMaterial,
                V3(0.02, side * spec.earSpread, middle + r.z * 0.55), Quaternion.RotationX(-side * 0.3), bottom);
            ear.addChild(CharacterPartModel.Ellipsoid(V3(0.45, 0.6, 0.6), innerMaterial, V3(0.6, 0, 0)));
            return ear;
        };
        body.leftEar = makeEar(1);
        body.rightEar = makeEar(-1);
        body.addChild(body.leftEar);
        body.addChild(body.rightEar);

        //arms
        for (const side of [1, -1]) {
            body.addChild(CharacterPartModel.Ellipsoid(V3(0.1, 0.08, 0.13), cream,
                V3(0.1, side * (r.y - 0.02), middle - 0.08), Quaternion.RotationX(-side * 0.5)));
        }

        //face
        for (const side of [1, -1]) {
            const eye = V3(0.4, side * 0.17, middle + 0.05);
            body.addChild(CharacterPartModel.Ellipsoid(V3(0.03, 0.055, 0.055), black, eye));
            body.addChild(CharacterPartModel.Ellipsoid(V3(0.012, 0.02, 0.02), white,
                V3(0.425, eye.y - 0.015, eye.z + 0.025)));
            body.addChild(CharacterPartModel.Ellipsoid(V3(0.035, 0.08, 0.05), blush,
                V3(0.34, side * 0.27, middle - 0.05), Quaternion.RotationZ(side * 0.65)));
        }
        body.addChild(CharacterPartModel.Ellipsoid(V3(0.012, 0.05, 0.016), ink, V3(0.438, 0, middle - 0.06)));
        return body;
    }
}
