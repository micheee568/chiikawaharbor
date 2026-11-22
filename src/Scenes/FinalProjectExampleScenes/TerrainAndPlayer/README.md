# TerrainAndPlayer

A height-map terrain and a player that walks on it. The terrain's heights live in a float texture (the height map): the CPU writes them, the vertex shader uses them to draw the surface, and the CPU reads them back to keep characters on the ground.

**What you see:** a grid of grassy hills and dips (a sinusoid), a player (the green box; its "hat" points the way it faces) and five cat-face bots standing on the terrain. You start in **Walk** mode: hold **W/S** (or ↑/↓) to walk and **A/D** (or ←/→) to turn; the mouse wheel moves the camera closer or farther. Choose **Debug** in the InteractionMode menu to fly the camera instead.

Controls:
- **Amplitude**: the height of the hills (and depth of the dips), in world units.
- **Frequency**: how many hills per world unit, along x and along y.

Things to look at:
- **Making heights** (`ExampleTerrainModel.setHeightsFromSinusoid` in `../common/terrain`): `amplitude * sin(2π f x) * sin(2π f y)` for every vertex, written with `setPixelNN`, then `setTextureNeedsUpdate()` to send the new heights to the GPU. The sliders call it again whenever they change.
- **Drawing heights** (`public/shaders/exampleterrain/exampleterrain.vert.glsl`): each vertex reads its height from the height map and moves up.
- **Standing on the terrain** (`standOnTerrain` in the scene model): a character's height is set to `terrain.getTerrainHeightAtPoint(xy)`. That lookup is **nearest-neighbor**: it returns the height of the closest vertex. Walk across a slope and watch the player move up and down in steps, sinking into the ground or floating a little between vertices.
- **Who does what**: the Walk mode (`../common/interactionmodes`) only reads keys and calls `walkPlayer`; the player model turns and moves itself (`walk`); the scene model keeps it on the terrain, because that involves two nodes. The camera snaps to a fixed spot behind the player every frame.

Not included: smooth (interpolated) heights between vertices; procedural (noise-based) terrain; texturing that changes with height or slope; deformable or endless terrain; and smoothed camera motion.

## Contents:
- [./TerrainAndPlayerSceneModel.ts](./TerrainAndPlayerSceneModel.ts): Builds the terrain from the controls, places the player and bots, keeps characters on the ground, and walks the player.
- [./TerrainAndPlayerSceneController.ts](./TerrainAndPlayerSceneController.ts): The model→view specs, the skybox, and the Walk and Debug modes.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
