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
        return mat;
    }

    setTime(material: AShaderMaterial, t: number) {
        material.setUniform("time", t);
    }

    setReflection(material: AShaderMaterial, texture: ATexture, pv: Mat4) {
    }
}
