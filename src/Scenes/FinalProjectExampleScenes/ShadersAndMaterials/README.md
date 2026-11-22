# ShadersAndMaterials

Writing your own shader and using it: a **shader model** (one compiled shader program, and a factory for materials), **materials** (instances of it, each with its own uniform values and textures), uniforms tied to controls, textures, vertex colors, and several point lights.

**What you see:** Lab Cat (textured), a dragon (colored per vertex) and a sphere (a single color), all drawn with the same custom shader (`public/shaders/examplematerial/`), lit by a light at the camera and a blue light to the left. Press **L** to add a light just in front of the camera (in the **NewLightColor** color) and **C** to remove the added lights. Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly.

Controls:
- **BlinnPhong** folder: ambient, diffuse, specular and specular exponent for Lab Cat and the dragon.
- **wobbleAmount / wobbleFrequency / wobbleSpeed**: the vertex shader moves each vertex along its normal by a sine wave that travels up the model. Set the amount to 0 to turn it off.
- **vertexColorAmount**: how much the per-vertex colors count (only the dragon has them).
- **useViewLight**: turns off light 0, the light at the camera, in the shader.

Things to look at:
- **The shader** (`public/shaders/examplematerial/*.glsl`): uniforms, varyings, `#ifdef USE_COLOR` for vertex colors, the `pointLights` array that Three.js fills in, and Blinn-Phong lighting.
- **The shader model** (`ExampleMaterialShaderModel.ts`): `CreateMaterial` ties each new material's uniforms to controls with `attachUniformToAppState`, and sets per-material values (`setTexture`, `setUniformColor`).
- **The long way** (`UnabridgedShaderLoading.ts`): the same shader loaded with every step written out (load the source files, make a shader model, register it, make a material, set every uniform). The sphere uses this material.
- **A uniform that changes every frame** (`time`): the scene model sets it on every material in `timeUpdate`.
- **Textures and vertex colors** come from the loaded assets: `createModelFromAsset` sets an asset's texture as the material's "diffuse" texture, and turns on vertex colors for assets that have them.
- **Lights**: `addViewLight()` (follows the camera) and `AVisiblePointLightModel3D` (a light drawn as a small sphere). Adding a light changes `NUM_POINT_LIGHTS`, and Three.js recompiles the shader for you. Light contributions add up, so keep lighting strengths well below 1 with several lights.

Not included: toon shading, normal mapping, procedural textures, reflections and shadows.

## Contents:
- [./ExampleMaterialShaderModel.ts](./ExampleMaterialShaderModel.ts): The shader model for the custom shader: its controls, and `CreateMaterial`, which ties uniforms to them.
- [./UnabridgedShaderLoading.ts](./UnabridgedShaderLoading.ts): Loading the same shader and making a material with every step written out.
- [./ShadersAndMaterialsSceneModel.ts](./ShadersAndMaterialsSceneModel.ts): Loads the shader and models, builds the three objects and the lights, adds and removes lights, and updates `time`.
- [./ShadersAndMaterialsSceneController.ts](./ShadersAndMaterialsSceneController.ts): The skybox and the Lights mode (Debug controls plus L and C).
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
