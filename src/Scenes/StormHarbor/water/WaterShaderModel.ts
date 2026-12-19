import {AShaderMaterial, AShaderModel, ATexture, Color, Mat4, Vec3} from "../../../anigraph";
import {FRESNEL_BIAS, REFLECTION_STRENGTH, WATER_LEVEL} from "../StormHarborConstants";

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
        mat.setUniform("fresnelBias", FRESNEL_BIAS);
        mat.setUniform("reflectionStrength", REFLECTION_STRENGTH);
        this.setDistortion(mat, 0.05);
        this.setToon(mat, 1, 3, 0.5, 0);
        this.setReflectionPV(mat, Mat4.Identity());
        return mat;
    }

    setWaterColor(material: AShaderMaterial, color: Color) {
        material.setUniformColor("deepColor", color);
    }

    setDistortion(material: AShaderMaterial, amount: number) {
        material.setUniform("reflectionDistortion", amount);
    }

    setToon(material: AShaderMaterial, amount: number, bands: number, foam: number, storm: number) {
        material.setUniform("toonAmount", amount);
        material.setUniform("toonBands", bands);
        material.setUniform("foamAmount", foam);
        material.setUniform("foamStorm", storm);
    }

    setLighting(material: AShaderMaterial, eye: Vec3, moon: Vec3) {
        material.setUniform("eyePosition", eye);
        material.setUniform("moonPosition", moon);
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
