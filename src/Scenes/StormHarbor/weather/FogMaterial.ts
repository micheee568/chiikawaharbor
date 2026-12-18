import {ACamera, AShaderMaterial, AssetManager} from "../../../anigraph";

const FOG_SHADER = "stormfog";

export class FogMaterial {
    static async Load() {
        await AssetManager.loadShaderMaterialModel(FOG_SHADER, "stormfog/stormfog.vert.glsl", "stormfog/stormfog.frag.glsl");
    }

    static Create(): AShaderMaterial {
        return AssetManager.CreateShaderMaterial(FOG_SHADER);
    }

    static setCameraUniforms(material: AShaderMaterial, camera: ACamera) {
    }
}
