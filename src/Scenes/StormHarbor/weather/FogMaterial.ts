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
        material.setUniform("near", camera.zNear);
        material.setUniform("far", camera.zFar);
        material.setUniform("inverseProjection", camera.getProjectionInverse().asThreeJS(), "mat4");
        material.setUniform("cameraWorld", camera.pose.getMat4().asThreeJS(), "mat4");
        material.setUniform("cameraWorldPosition", camera.position);
    }
}
