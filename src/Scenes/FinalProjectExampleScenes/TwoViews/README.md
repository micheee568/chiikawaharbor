# TwoViews

One scene drawn twice, side by side, by two cameras and two sets of views.

**What you see:** on the left, the scene through the camera you move: three cat-face bots walking around circles on a ground, one with a ring of blue spheres. On the right, a map of the same scene seen from straight above, with north (+y) up: the bots are drawn as flat tiles, and the spheres are left out. Drag (anywhere) to orbit the left camera, scroll to zoom, W/A/S/D/R/F to fly (Debug mode).

Controls:
- **ShowSpheresOnMap**: turns the map pass's view filter off, so the spheres appear on the map too.

Things to look at:
- **Two passes with viewports** (`TwoViewsSceneController.initModelViewSpecs`): each `ARenderPass` draws into a `viewport`, `[x, y, width, height]` as fractions of the canvas from its bottom-left corner. The main pass gets the left half, the map pass the right half.
- **A second scene view**: `createSceneView("map", this.model.modelGraph)` makes a second set of view objects for the same model graph. Both sets follow the model, so a bot that moves moves in both pictures. Each scene view has its own model→view specs: bots are boxes (`ExampleBotView`) in the main one and flat tiles (`nodes/MapTileView.ts`) in the map.
- **Spec order**: `addModelViewSpec(Model, View)` with no scene-view name registers with every scene view that exists *at that moment*. The main specs are registered before the map's scene view is created; the map's own specs name it (`..., undefined, "map")`).
- **`viewFilter`**: the map pass calls `showOnMap(view)` for each view, every frame; returning `false` leaves that view (and its children) out of that pass only. The models aren't changed, so the main pass still draws the spheres. (A pass's `hide: [model, ...]` list does the same for a fixed set of models.)
- **`setMainRenderPass`**: adding passes in `initModelViewSpecs` (before `initRendering`) means the scene gets no automatic main pass, so the controller names one. The main pass's camera is the one the Debug mode moves and the one used for picking.
- **Camera shapes** (`TwoViewsSceneModel.onContextResize`): each camera fills half the canvas, so when the canvas is resized both get an aspect ratio of half the canvas's. Without this, both pictures would look squeezed.
- **The map camera** (`TwoViewsSceneModel.initCamera`): a second `ACameraModel3D` looking straight down, added to the scene graph.

Not included: different shading styles per view (both views use the same plain materials), and per-view effects such as outlines.

## Contents:
- [./nodes](./nodes/README.md): The map-tile view for the bots.
- [./TwoViewsSceneModel.ts](./TwoViewsSceneModel.ts): The scene, the map camera, and resizing both cameras.
- [./TwoViewsSceneController.ts](./TwoViewsSceneController.ts): The two scene views and their specs, the two passes with viewports, the view filter, and the main pass.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
