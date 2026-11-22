import {AShaderMaterial, AShaderModel, AssetManager, Color} from "../../../anigraph";
import {ExampleMaterialShaderModel} from "./ExampleMaterialShaderModel";

/**
 * # Loading a shader and making a material, the long way
 *
 * `ExampleMaterialShaderModel` hides most of the steps of using a custom shader. This file does the same job
 * with nothing hidden, using only the engine's generic classes. The scene uses it for the sphere, so you can compare.
 *
 * The steps:
 * 1. **Load the source files** and register them under a name (`AssetManager.shaders.LoadShader`).
 * 2. **Create a shader model** from that name (`AShaderModel.CreateModel`) and register it with the asset manager
 *    so any code can make materials from it by name (`AssetManager.materials.setMaterialModel`).
 * 3. **Create a material** from the model (`AssetManager.CreateShaderMaterial(name)`), then **set every uniform** the
 *    shader declares, by hand. A uniform you never set reads as 0 (or false) in the shader.
 */

/** The name we register this copy of the shader under. Any unused name works. */
export const LONG_WAY_SHADER_NAME = "examplematerialLongWay";

/** Steps 1 and 2. Call from `PreloadAssets`. */
export async function LoadShaderTheLongWay() {
    /**
     * Paths are relative to `public/shaders/`. Here the files are in the `examplematerial` folder, whose name differs
     * from the name we register, so we pass both paths. (With only a name, the paths default to
     * `{name}/{name}.vert.glsl` and `{name}/{name}.frag.glsl`.)
     */
    await AssetManager.shaders.LoadShader(
        LONG_WAY_SHADER_NAME,
        "examplematerial/examplematerial.vert.glsl",
        "examplematerial/examplematerial.frag.glsl",
    );
    const shaderModel = await AShaderModel.CreateModel(LONG_WAY_SHADER_NAME);
    await AssetManager.materials.setMaterialModel(LONG_WAY_SHADER_NAME, shaderModel);
}

/** Step 3: a material with every uniform set by hand. */
export function CreateMaterialTheLongWay(tint: Color): AShaderMaterial {
    const mat = AssetManager.CreateShaderMaterial(LONG_WAY_SHADER_NAME);

    // Lighting strengths: fixed numbers for this material, not tied to the sliders. Light colors add up, so with
    // several lights keep these well below 1, or the surface saturates to white.
    mat.setUniform("ambient", 0.03);
    mat.setUniform("diffuse", 0.35);
    mat.setUniform("specular", 0.25);
    mat.setUniform("specularExp", 40);

    // Surface color. No texture: setTexture with undefined makes diffuseMapProvided false.
    mat.setUniformColor("tint", tint);
    mat.setUniform("vertexColorAmount", 0);
    mat.setTexture("diffuse", undefined);

    // The wobble and view-light uniforms follow the same controls as the other materials.
    const C = ExampleMaterialShaderModel.Controls;
    mat.attachUniformToAppState("wobbleAmount", C.WobbleAmount);
    mat.attachUniformToAppState("wobbleFrequency", C.WobbleFrequency);
    mat.attachUniformToAppState("wobbleSpeed", C.WobbleSpeed);
    mat.attachUniformToAppState("useViewLight", C.UseViewLight);
    mat.setUniform("time", 0);
    return mat;
}
