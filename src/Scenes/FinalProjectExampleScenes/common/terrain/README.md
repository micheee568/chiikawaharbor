# terrain

A terrain made from a flat, subdivided plane whose vertices are pushed up to heights stored in a **height map** (a float texture with one value per vertex: its height in world units).

- The CPU side (`ExampleTerrainModel`) writes the heights, here a sinusoid (`setHeightsFromSinusoid`), and calls `setTextureNeedsUpdate()` to send them to the GPU.
- The GPU side (the vertex shader in `public/shaders/exampleterrain/`) reads each vertex's height and moves it up. The fragment shader draws one repeating texture with simple diffuse lighting.
- `getTerrainHeightAtPoint(xy)` reads the heights back so characters can stand on the ground. It is a **nearest-neighbor** lookup: it returns the height of the closest vertex. A character crossing a slope moves up and down in small steps and can sink into or float above the surface between vertices.

Not included: smooth (interpolated) heights between vertices, procedural (noise-based) terrain generation, and texturing that changes with height or slope.

## Contents:
- [./ExampleTerrainModel.ts](./ExampleTerrainModel.ts): The terrain model: creates the height map and material, sets sinusoidal heights, and looks up the height at a point.
- [./ExampleTerrainView.ts](./ExampleTerrainView.ts): Its view (the engine's terrain view does the work).
- [./ExampleTerrainShaderModel.ts](./ExampleTerrainShaderModel.ts): The shader model (a material factory) for `public/shaders/exampleterrain/`.
- [./TerrainGrid.ts](./TerrainGrid.ts): Converts between a point on the terrain and its height-map texel.
- [./index.ts](./index.ts): Exports.
