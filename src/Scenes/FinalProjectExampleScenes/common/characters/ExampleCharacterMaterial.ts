import {AShaderMaterial, ATexture} from "../../../../anigraph";
import {ABlinnPhongShaderModel} from "../../../../anigraph/rendering/shadermodels";

/**
 * The material the shared characters use: the engine's textured Blinn-Phong shader (`public/shaders/blinnphong/`),
 * with a diffuse texture. Call `await ExampleCharacterMaterial.LoadShaderModel()` once, in `PreloadAssets`, before
 * creating characters.
 */
export class ExampleCharacterMaterial {
    /** The shared shader model (a factory for materials), set by {@link LoadShaderModel}. */
    static ShaderModel: ABlinnPhongShaderModel;

    /** Loads the Blinn-Phong shader, once. */
    static async LoadShaderModel() {
        if (this.ShaderModel === undefined) {
            this.ShaderModel = await ABlinnPhongShaderModel.CreateModel("blinnphong") as ABlinnPhongShaderModel;
        }
    }

    /** Creates a new material, with `texture` as its diffuse texture (or a plain white surface if undefined). */
    static Create(texture?: ATexture): AShaderMaterial {
        const material = this.ShaderModel.CreateMaterial();
        material.setTexture("diffuse", texture);
        return material;
    }
}
