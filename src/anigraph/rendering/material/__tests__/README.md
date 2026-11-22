# __tests__

Jest specs for the material module.

## Contents:
- [./MaterialGUIControls.test.ts](./MaterialGUIControls.test.ts): Tests the four control-spec builders (`MaterialGUIControl`/`MaterialGUIColorControl`, `ShaderUniformGUIControl`/`ShaderUniformGUIColorControl`) that share `AMaterialModelBase.GUIControlSpec`, including the truthiness fallback and the uniform path's `'float'` type.
- [./MaterialFixes.test.ts](./MaterialFixes.test.ts): Checks the `AMaterialModel` constructor argument order, `ALineMaterialModel.getMaterialGUIParams` on a plain `AMaterial`, `AShaderMaterial.Clone` copying uniforms and textures, and `setUniformColor`'s `alpha` argument.
- [./OpaqueByDefault.test.ts](./OpaqueByDefault.test.ts): Shader materials are opaque by default; `supportsTransparency` opts in; `AAssetManager.NewShaderModel` makes the built-in see-through shaders (`rgba`, `textured2D`, the 2D particle shaders) transparent; instanced particle materials are transparent.
- [./ShaderLoadWait.test.ts](./ShaderLoadWait.test.ts): `AShaderModel.ShaderSourceLoaded`/`CreateModel` and `AssetManager.loadShaderMaterialModel` wait for a shader whose files are still downloading, and don't reload a shader that has finished loading.
