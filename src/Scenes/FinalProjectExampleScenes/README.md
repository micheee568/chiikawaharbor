# FinalProjectExampleScenes

Example scenes for the final project. Each one shows a few engine features in a small, heavily commented scene, and deliberately stops short of the features you build yourself. Start your own project by copying `Starter`.

To run a scene, make its line the one uncommented `import AppClasses from "./Scenes/..."` line in `src/MainApp.tsx`, then `yarn start`. Or run the example gallery (`npm run start-examplegallery`) and pick a scene from it.

Conventions in every scene:
- **z is up**, and the ground is the xy plane.
- **Node models own their behavior**; the scene model handles what involves several nodes; the controller (and its interaction modes) only translate input into calls on the scene model.
- Every model class has a unique `@ASerializable` name and every view and interaction mode class an `@ALabel`. Here they all start with `fpexamples.`; use your own prefix in your project.
- Each scene's README says what it shows, its controls, where to look, and what it leaves out. Its `index.ts` also has a
  short `Description` (summary, "Demonstrates" and "Try" lists), which the page shows above the render window
  whenever the canvas isn't full-window. Give your own scenes one too.

## Contents:
- [./Starter](./Starter/README.md): The blank project to copy: a scene model and controller, one custom node (a spinning cube) with its controls, a light, a skybox and the Debug camera.
- [./NodesAndModels](./NodesAndModels/README.md): Custom node classes and model→view specs, a hierarchy (a chain of bots), loaded 3D models (.obj, .glb, .ply), PRSA vs. matrix transforms, and adding nodes by clicking.
- [./ShadersAndMaterials](./ShadersAndMaterials/README.md): A custom shader, its shader model and materials, uniforms tied to controls, textures, vertex colors, and adding lights.
- [./TerrainAndPlayer](./TerrainAndPlayer/README.md): A height-map terrain shaped by a sinusoid (amplitude and frequency sliders), and a player that walks on it with a nearest-neighbor height lookup and a camera that follows.
- [./Particles](./Particles/README.md): An instanced stream of particles that travel in a line, change color and fade, then start over; and spheres orbiting a moving node.
- [./InteractionModes](./InteractionModes/README.md): Four interaction modes made three ways: placing with a cursor, dragging with picking, walking with held keys, and looking with pointer lock.
- [./RenderToTexture](./RenderToTexture/README.md): A second camera draws the scene into a texture (a render target) that a screen in the scene shows; `hide`, `beforeRender`, a depth texture and the render-target debug view.
- [./PostProcessing](./PostProcessing/README.md): The scene drawn into a texture, then redrawn through a sine-warp shader by full-screen passes, with a ping-pong target to repeat the warp.
- [./TwoViews](./TwoViews/README.md): One scene drawn side by side by two cameras through two scene views (bots drawn differently in each); viewports, `viewFilter` and `setMainRenderPass`.
- [./HUDAndText](./HUDAndText/README.md): A pixel-overlay HUD drawn over the scene (a timer, a click counter, a crosshair) and text labels that follow moving objects on screen.
- [./Transparency](./Transparency/README.md): Overlapping see-through panels, with controls for blending, depth test, depth write, sorting and render order.
- [./TimedActionsAndSound](./TimedActionsAndSound/README.md): Click a bot to spin it, press N to slide the row: node and scene timed actions, easing curves (`BezierTween`), handles, and sounds.
- [./MultiWindow](./MultiWindow/README.md): Two render windows on one scene model: walk the player in one, and a map that follows it in the other; per-window cameras, graphs and view specs.
- [./SaveAndLoad](./SaveAndLoad/README.md): A tiny level editor: place bots and walls by clicking, save the level to a JSON file (or the browser) and load it back; `@ASerializable` names, saved fields, and materials saved by reference.
- [./Triangulation](./Triangulation/README.md): A square on the ground filled with 100 random points, triangulated with the `cdt2d` npm package (the square's sides as constraint edges) and drawn as a wireframe; a Resample button.
- [./common](./common/README.md): Nodes and an interaction mode shared by several scenes: terrain, characters, particles, the Walk mode.
- [./__tests__](./__tests__/README.md): Checks the rules every example scene follows.
