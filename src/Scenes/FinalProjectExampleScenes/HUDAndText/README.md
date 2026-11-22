# HUDAndText

Text in two places: a HUD (heads-up display) drawn over the scene, and name signs that are part of the scene.

**What you see:** three cat-face bots walking around circles on a ground. In the top-left corner, a timer; in the top-right corner, a click counter; in the middle, a yellow "+" crosshair; and above each bot a "Bot 1/2/3" sign that it carries along, turning with it. Click the canvas to count a click. Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly (the interaction mode "Click to count" is the Debug mode plus clicking).

Controls:
- **ShowLabels**: show or hide the bots' signs.
- **ShowCrosshair**: show or hide the crosshair.

Things to look at:
- **Text as a texture** (`nodes/HUDTextModel.ts`): an `ATextTexture` is a texture the browser draws text into. It's shown on a rectangle with the texture's own material (`texture.createMaterial()`), which blends the soft edges of the letters correctly. Giving it a `fixedSize` keeps the rectangle's shape when the text changes; `setText` only redraws when the text changes.
- **A pixel overlay** (`HUDAndTextSceneModel.initCamera`, `HUDAndTextSceneController.initRendering`): `APixelOverlay.AddToSceneModel` creates a second model graph ("HUD") with an orthographic camera in which one world unit is one CSS pixel, origin at the bottom-left corner. The controller registers the graph (`registerModelGraphs`) and draws it with a second render pass after the main one. `APixelOverlay.PassParams` makes that pass keep the picture under it, clear depth (so the HUD is always on top) and ignore clicks.
- **Resizing** (`onContextResize`): when the canvas changes size, the overlay camera is refit (`APixelOverlay.FitCamera`) and the readouts are moved to the new corners.
- **Text in the scene** (`nodes/BotLabelModel.ts`, `initScene`): each bot's sign is a flat quad sized in world units, added with `bot.addChild(label)`. As a child, it moves and turns with the bot, gets smaller with distance and thin when seen edge-on, and nothing has to update it. It is two quads back to back (the back one with its texture flipped) on a front-faces-only material, so the text reads correctly from both sides.
- **Counting clicks** (`ClickCountMode` in the controller): the Debug mode, subclassed to add `onClick`. The controller only forwards the click to the scene model (`countClick`).
- **Draw order**: the text material doesn't write depth, and the renderer draws things in the order they were added, so later HUD items draw on top of earlier ones.

Not included: a game score, health bars, menus, and other game interfaces; labels that always face the camera (billboards) or that avoid overlapping each other.

## Contents:
- [./nodes](./nodes/README.md): The HUD text box (readouts, crosshair) and the bots' name signs.
- [./HUDAndTextSceneModel.ts](./HUDAndTextSceneModel.ts): The main graph (ground, bots with their signs) and the HUD graph (overlay camera, readouts, crosshair); resizing; updating the readouts each frame.
- [./HUDAndTextSceneController.ts](./HUDAndTextSceneController.ts): Registers the HUD graph, the model→view specs, the HUD render pass, and the click-counting mode.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
