import {AShaderMaterial, ATexture} from "../../../../anigraph";
import {ATerrainShaderModel} from "../../../../anigraph/rendering/shadermodels";

/**
 * The shader model for {@link ExampleTerrainModel}. A shader model is a *factory for materials*: it holds one
 * compiled shader program (here `public/shaders/exampleterrain/`), and every call to `CreateMaterial` gives a new
 * material, an instance of that program with its own uniform values.
 *
 * The shader (read its two `.glsl` files; they are short):
 * - **vertex shader:** moves each vertex up to the height stored in the height map (a displacement map);
 * - **fragment shader:** colors the surface with the `diffuse` texture and lights it with simple diffuse (N·L)
 *   lighting from the scene's point lights.
 */
export class ExampleTerrainShaderModel extends ATerrainShaderModel {
    /** The shader's folder and file name in `public/shaders/`. */
    static SHADER_NAME = "exampleterrain";

    /**
     * Creates a terrain material.
     * @param groundTexture the color texture (the shader's `diffuseMap`)
     * @param heightMap the height map (the shader's `heightMap`)
     * @param texCoordScale how many times the color texture repeats across the terrain
     */
    CreateMaterial(groundTexture: ATexture, heightMap?: ATexture, texCoordScale: number = 10): AShaderMaterial {
        /**
         * The parent class sets the textures and the `texCoordScale` uniform. `setTexture(name, texture)` sets three
         * uniforms in the shader: `{name}Map` (the sampler2D), `{name}MapProvided` (a bool, false if the texture is
         * undefined) and `{name}Size` (its size in pixels). So this sets `diffuseMap`, `heightMap`, `heightSize`, ...
         */
        return super.CreateMaterial(groundTexture, heightMap, texCoordScale);
    }
}
