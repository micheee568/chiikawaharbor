import {AShaderMaterial, ATexture, Color} from "../../../anigraph";
import {ABlinnPhongShaderModel} from "../../../anigraph/rendering/shadermodels";
import {SKYBOX_ROTATION, WATER_LEVEL} from "../StormHarborConstants";

//shader for every lit obj in harbor

export class HarborObjectShaderModel extends ABlinnPhongShaderModel {
    static Instance: HarborObjectShaderModel;

    static async Load() {
        if (!HarborObjectShaderModel.Instance) {
            HarborObjectShaderModel.Instance = await HarborObjectShaderModel.CreateModel("harborobject") as HarborObjectShaderModel;
        }
    }

  
    CreateMaterial(texture?: ATexture, tint: Color = Color.White(), emissive: Color = Color.FromRGBA(0, 0, 0, 0)): AShaderMaterial {
        const mat = super.CreateMaterial();
        mat.setUniform("ambient", 0.15);
        mat.setUniform("diffuse", 0.8);
        mat.setUniform("specular", 0.3);
        mat.setUniform("specularExp", 30);
        mat.setUniform("vertexColorAmount", 0);
        mat.setTexture("diffuse", texture);
        mat.setUniformColor("tint", tint);
        mat.setUniformColor("emissive", emissive);
        mat.setUniform("clipBelowWater", false);
        mat.setUniform("waterLevel", WATER_LEVEL);
        mat.setUniform("toonBands", 3);
        mat.setUniform("toonAmount", 1);
        mat.setUniform("rimStrength", 0.35);
        mat.setUniform("rimPower", 3);
        mat.setUniform("sceneToWorld", SKYBOX_ROTATION.getInverse().Mat4().asThreeJS());
        return mat;
    }

    CreateCharacterMaterial(color: Color): AShaderMaterial {
        const mat = this.CreateMaterial(undefined, color);
        mat.setUniform("ambient", 0.45);
        mat.setUniform("diffuse", 0.6);
        mat.setUniform("specular", 0.12);
        mat.setUniform("rimStrength", 0.6);
        mat.setUniform("rimPower", 2.5);
        return mat;
    }
}
