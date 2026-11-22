# Shaders

GLSL shader programs loaded at runtime by `ShaderManager` (see `src/anigraph/rendering/material/ShaderManager.ts`). Each subdirectory `NAME` contains a `NAME.vert.glsl` / `NAME.frag.glsl` pair, loaded with:

```typescript
AssetManager.shaders.LoadShader(SHADER_NAME);
```

A shader in a folder whose files are named differently is loaded with explicit paths, for example
`AssetManager.loadShaderMaterialModel("myname", "myfolder/my.vert.glsl", "myfolder/my.frag.glsl")`.

The engine's standard shaders: `blinnphong`, `charactershader`, `diffuse`, `terrain`, `textured`, `textured2D`,
`instancedTexture2D`, `particleTexture2D`, `exampleparticle`, `instancedparticle`, `rgba`, `line` and `simple`.

The final project example scenes (`src/Scenes/FinalProjectExampleScenes/`) add four of their own: `exampleterrain/`
(the shared terrain: height-map displacement, one repeating texture, diffuse lighting), `examplematerial/` (the
ShadersAndMaterials scene: Blinn-Phong with a texture, vertex colors, a tint and a vertex wobble), `examplescreen/`
(RenderToTexture's screens) and `examplepost/` (PostProcessing's full-screen passes: the sine warp and the display
pass).
