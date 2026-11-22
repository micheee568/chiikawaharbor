/**
 * Shader materials are opaque by default (2026-11-20): three.js draws opaque objects first and never sorts them among
 * see-through ones. See-through models opt in: the particle model, and the built-in see-through shaders that
 * `AssetManager` registers by name.
 */
// Load a higher-level module first; the engine has a circular import that only resolves in this order.
import {AMeshModel2D, AShaderModel, AssetManager} from "../../../index";
import {AAssetManager} from "../../../fileio/AAssetManager";
import {AInstancedParticleSystemShaderModel} from "../../../effects/particles/InstancedParticles/AInstancedParticleSystemShaderModel";

new AMeshModel2D();

/** A model with stand-in shader source (nothing here compiles shaders). */
function withSource<T extends AShaderModel>(model: T): T {
    // @ts-ignore -- protected; stands in for loading the shader files.
    model._shaderSource = {vertexSource: "void main(){}", fragSource: "void main(){}"};
    return model;
}

describe("shader materials are opaque by default", () => {
    test("a plain shader model makes opaque materials, and supportsTransparency opts in", () => {
        const model = withSource(new AShaderModel("opaqueTestShader"));
        expect(model.supportsTransparency).toBe(false);
        expect(model.CreateMaterial().threejs.transparent).toBe(false);
        model.supportsTransparency = true;
        expect(model.CreateMaterial().threejs.transparent).toBe(true);
    });

    test("the built-in see-through shaders registered by name are transparent; others are opaque", () => {
        const D = AssetManager.DEFAULT_MATERIALS;
        for (const name of [D.RGBA_SHADER, D.TEXTURED2D_SHADER, D.INSTANCED_TEXTURE2D_SHADER, D.PARTICLE_TEXTURE_2D_SHADER]) {
            expect(AAssetManager.NewShaderModel(name).supportsTransparency).toBe(true);
        }
        expect(AAssetManager.NewShaderModel(D.TEXTURED_SHADER).supportsTransparency).toBe(false);
        expect(AAssetManager.NewShaderModel("blinnphong").supportsTransparency).toBe(false);
    });

    test("instanced particle materials are transparent and don't write depth", () => {
        const model = withSource(new AInstancedParticleSystemShaderModel("opaqueTestParticles"));
        const material = model.CreateMaterial();
        expect(material.threejs.transparent).toBe(true);
        expect(material.threejs.depthWrite).toBe(false);
    });
});
