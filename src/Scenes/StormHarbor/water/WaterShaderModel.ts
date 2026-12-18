import {AShaderMaterial, AShaderModel, ATexture, Color, Mat4} from "../../../anigraph";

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
        return mat;
    }

    setTime(material: AShaderMaterial, t: number) {
    }

    setReflection(material: AShaderMaterial, texture: ATexture, pv: Mat4) {
    }
}
