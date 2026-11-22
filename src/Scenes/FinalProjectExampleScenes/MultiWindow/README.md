# MultiWindow

One scene shown in two render windows: a big window where you walk, and a small map.

**What you see:** two windows side by side. In the big one, a tank-textured player on hilly grass with cat-face bots around, and a camera behind the player (the Walk mode). In the small one, a map looking straight down at the whole terrain, with a white square floating above the player ("you are here"). Walk with W/A/S/D or the arrow keys **with the pointer over the big window** (keys go to the window under the pointer); the white square moves on the map.

Controls:
- **InteractionMode**: Walk (default) or Debug (fly the big window's camera). The map window has no modes of its own.

Things to look at:
- **Declaring windows** (`index.ts`): `RenderWindows` lists the windows. Each has a name (the first must be the main window, `AppStateEnums.MAIN_RENDER_WINDOW`), its own controller class, a title, and a `layout` (`colSpan` out of 12 columns, and an `aspect` ratio). `SceneControllerClass` is the main window's controller. Each window gets its own controller and its own views, and all of them listen to the same scene model.
- **A camera per window** (`MultiWindowSceneModel.initCamera`, `MapWindowController.getCameraKey`): the model registers a second camera with `setCameraModel(key, camera)`, and the map's controller returns that key from `getCameraKey()`. A Three.js window draws through its camera's view in the main graph, so the camera is also added with `addNode`. Resizing a window resizes only its own camera.
- **A graph only one window shows** (`MapWindowController.registerModelGraphs`): the model puts the marker in its own model graph (`createModelGraph`), and only the map's controller registers that graph. In a Three.js window, each registered graph has its own scene view, and the automatic main pass draws only the main one, so the map's controller adds a second render pass that draws the map-only graph over the same picture (no clearing). Lights only light the graph they're in, so the map-only graph has its own light (without one, the Blinn-Phong shader draws the marker red, its sign that there are no lights).
- **View specs per window**: each controller registers views for every model class in the graphs it shows. A missing spec throws an error naming the class.
- **Interaction modes across windows**: modes are shared by name. Picking Debug or Walk in the control panel switches every window that defines that mode; a window that doesn't define it (the map) uses its default mode, which does nothing.
- **Keyboard input** goes to the window under the pointer, not the one that was clicked.
- **A fixed map camera** (`initCamera`): it never moves; it is high enough above the middle of the terrain that its field of view takes in the whole terrain. Only the marker moves (`updateMap`).

Not included: a map that follows or zooms; a smoothed or lagging camera; clicking on the map to do things; a map drawn in a different style (for that, see TwoViews' second scene view); split-screen multiplayer.

## Contents:
- [./MultiWindowSceneModel.ts](./MultiWindowSceneModel.ts): The terrain, player and bots; the map camera (registered under a key); the map-only graph with its marker; walking; moving the marker with the player every frame.
- [./MainWindowController.ts](./MainWindowController.ts): The main window: view specs, skybox, and the Walk and Debug modes.
- [./MapWindowController.ts](./MapWindowController.ts): The map window: its camera key, the extra graph and the pass that draws it, its own view specs, and no interaction modes.
- [./index.ts](./index.ts): Exports the scene's classes, the two `RenderWindows` with their layouts, and the scene's `Description` (shown above the render windows).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
