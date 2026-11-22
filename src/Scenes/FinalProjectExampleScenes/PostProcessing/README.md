# PostProcessing

Drawing the scene into a texture, then changing the image with full-screen shader passes before it reaches the screen.

**What you see:** a ground with a 3×3 grid of cat-face bots, with wavy vertical edges: the whole image is shifted sideways by a sine of its height. Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly (Debug mode); the warp stays on the screen while the scene moves under it.

Controls:
- **WarpPasses**: how many times the warp is applied, 0 to 3. At 0 you see the scene unchanged; each extra pass warps the previous result again.
- **warpAmount** and **warpWaves**: the warp shader's uniforms (largest shift as a fraction of the width, and number of waves from bottom to top).
- **grayscale**: the display pass shows the image in gray.
- **Show Target** (and **Show Target Layout**, **Show Target Exposure**): the render-target debug view. "scene" is the unwarped picture; "warped.a" and "warped.b" are the two halves of the ping-pong target.

Things to look at (all in `PostProcessingSceneController.initRendering`):
- **The main pass into a texture**: `this.mainRenderPass.renderTarget = this.sceneTarget` makes the main pass draw the scene into a render target instead of the canvas. The scene model doesn't know: post-processing is all in the controller.
- **Managed render targets**: `addRenderTarget("scene", {format: "rgba8"})` with no size follows the canvas's resolution. `"rgba8"` (8 bits per channel) is enough for a picture and uses a quarter of the default float format's memory.
- **Full-screen passes**: an `AFullScreenPass` draws one quad over the whole destination with a material. Its `inputs` are bound on that material every frame (`input` is `inputMap` in GLSL). An input can be a function, as in the display pass, which picks its input each frame.
- **A ping-pong target**: `addPingPongTarget("warped")` makes two targets used in turn. A pass can't read the texture it's drawing into, so the warp passes write one while reading the other, and `autoSwap: true` swaps them after each pass. The chain starts again from the scene image every frame.
- **Turning passes on and off**: setting a pass's `visible` to false skips it (and its swap).
- **The shaders** (`public/shaders/examplepost/`): a shared vertex shader, the warp, and the display shader. They are loaded with explicit file paths because they share a folder.

Not included: effects that read the depth buffer (fog, depth of field), blur, bloom, motion blur and other effects that combine several frames, edge detection, and color grading.

## Contents:
- [./PostProcessingSceneModel.ts](./PostProcessingSceneModel.ts): The control-panel entries and an ordinary scene (ground and bots).
- [./PostProcessingSceneController.ts](./PostProcessingSceneController.ts): The render targets and passes: the main pass into a texture, the warp passes through a ping-pong target, and the display pass to the canvas.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
