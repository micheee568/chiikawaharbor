# RenderToTexture

Drawing the scene through a second camera into a texture, and showing that texture on a screen in the scene.

**What you see:** a ground with three cat-face bots (one walks back and forth), a small white box (the second camera), and a large screen at the back. The screen shows what the second camera sees, live. Drag to orbit the main camera, scroll to zoom, W/A/S/D/R/F to fly (Debug mode).

Controls:
- **CameraAngle**: moves the second camera around a circle.
- **FollowBot**: when on, the second camera turns to keep the walking bot in view; when off, it looks at the middle of the scene.
- **ShowUVs**: shows the screen's texture coordinates as colors (red = u, green = v) instead of the picture. The picture's bottom-left corner is at (0, 0).
- **Show Target** (and **Show Target Layout**, **Show Target Exposure**): the render-target debug view. Pick "tv" to see the texture itself over the canvas, or "tv (depth)" to see its depth texture (near is dark, far is light; raise the exposure if it looks black).

Things to look at:
- **A render target** (`RenderToTextureSceneController.initRendering`): `addRenderTarget("tv", {width, height, depth, format})` makes a texture you can draw into. Its size is fixed (1024×576), and the second camera, the screen and the texture all have the same 16:9 shape, so the picture isn't stretched.
- **A render pass into it**: a pass draws the same scene views (`mainSceneView`) through a different camera (`cameraModel`) into the target (`renderTarget`). Inserting it at position 0 makes it draw before the main pass, so the screen shows this frame's picture.
- **`hide`**: the pass leaves the screen and the camera's body out of its picture, for that pass only. The main pass still draws both. (A texture can't be read and written in the same draw, so a screen must never appear in the pass that draws its own picture.)
- **`beforeRender`**: a function the pass calls just before it draws. Here it calls the model's `aimTVCamera()`, which places and aims the camera.
- **The second camera** (`RenderToTextureSceneModel.initScene`): an `ACameraModel3D` with a fixed aspect ratio, added to the scene graph like any node. `aimTVCamera()` gives the camera body the same pose.
- **Showing a texture on a quad** (`nodes/ScreenModel.ts`, `public/shaders/examplescreen/`): each corner of the quad has texture coordinates, and the unlit shader looks the picture up at the interpolated coordinates. `setTexture("picture", texture)` on the material is read in GLSL as `pictureMap`.
- **The depth texture**: the target's `depthTexture` holds each pixel's depth. Here it's only shown in the debug view.

Not included: mirrors or reflections (the second camera is placed by a slider, not computed from the main camera), and effects that use the depth texture.

## Contents:
- [./nodes](./nodes/README.md): The screen and the walking bot.
- [./RenderToTextureSceneModel.ts](./RenderToTextureSceneModel.ts): Builds the ground, bots, second camera and screen; `aimTVCamera()` places and aims the second camera.
- [./RenderToTextureSceneController.ts](./RenderToTextureSceneController.ts): The model→view specs, the render target, the second render pass (`hide`, `beforeRender`), and the debug view.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
