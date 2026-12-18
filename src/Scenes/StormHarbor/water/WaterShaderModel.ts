import {AShaderMaterial, AShaderModel, ATexture, Color, Mat4} from "../../../anigraph";
import {WATER_LEVEL} from "../StormHarborConstants";

export class WaterShaderModel extends AShaderModel {
    static Instance: WaterShaderModel;

    static async Load() {
        if (!WaterShaderModel.Instance) {
            WaterShaderModel.Instance = await WaterShaderModel.CreateModel("stormwater") as WaterShaderModel;
        }
    }

    CreateMaterial(): AShaderMaterial {
        const mat = super.CreateMaterial();
        mat.setUniformColor("deepColor", Color.FromString("#0d2a3a"));
        mat.setUniform("waterLevel", WATER_LEVEL);
        this.setReflectionPV(mat, Mat4.Identity());
        return mat;
    }

    setTime(material: AShaderMaterial, t: number) {
        material.setUniform("time", t);
    }

    setReflectionTexture(material: AShaderMaterial, texture: ATexture) {
        material.setTexture("reflection", texture);
    }

    setReflectionPV(material: AShaderMaterial, pv: Mat4) {
        material.setUniform("reflectionPV", pv.asThreeJS(), "mat4");
    }
}
