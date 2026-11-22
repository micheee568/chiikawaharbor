# Transparency

How see-through things are drawn, and the settings that make them look right or wrong.

## How three.js draws transparent things

- **Opaque first.** three.js splits the scene into opaque objects (`material.transparent = false`) and transparent ones (`true`), and draws all the opaque ones first, then the transparent ones. AniGraph's shader materials are opaque unless their shader model says otherwise (`supportsTransparency = true`; the engine's `rgba`, particle and text shaders do), so here the ground and the bot are opaque and the panels transparent. Don't mark something transparent unless it's see-through: transparent objects are sorted among each other, and an opaque-looking one can then be drawn after, and hidden by, panels behind it.
- **Depth test and depth write.** The depth buffer stores, for each pixel, the depth of the nearest surface drawn there so far. With **depth test** on (`depthTest`), a new pixel is drawn only if it is nearer than that. With **depth write** on (`depthWrite`), drawing a pixel also records its depth, so anything drawn *later* behind it is skipped. For opaque objects both are on, and the order they are drawn in doesn't matter: the depth buffer keeps the nearest surface.
- **Order matters for transparent objects.** A see-through pixel is blended with whatever is already in the picture, so whatever is behind it must be drawn first. If a transparent object also writes depth, things drawn after it and behind it are skipped: they disappear behind it instead of showing through.
- **Sorting.** With the renderer's `sortObjects` on, three.js sorts transparent objects from farthest to nearest every frame, by each object's center (after `renderOrder`, which wins if it is set). With it off (AniGraph's default in 3D scenes), they are drawn in the order they were added. Sorting by center works for small, separate objects, and fails for large ones and for objects that intersect.

## The best settings for this scene

**Normal blending, DepthTest on, DepthWrite off, SortObjects on, RenderOrder "All 0"** (the **UseBestSettings** button sets these):
- The ground and the bot are opaque, so they are drawn first and fill the depth buffer.
- The panels are then drawn from back to front, so each one blends over the ones behind it.
- Depth test keeps the parts of the panels that are behind the bot hidden.
- Depth write is off, so if the sort is ever wrong (for example, from a camera position where the order of the panels' centers doesn't match what overlaps what), a panel can't hide the ones behind it. The worst case is slightly wrong colors, not missing panels.

The scene starts with SortObjects off, so you can see the problem first.

## The scene

**What you see:** three overlapping see-through panels, red nearest the camera, then green, then blue, in front of an opaque cat-face bot. Drag to orbit (look from behind as well), scroll to zoom, W/A/S/D/R/F to fly (Debug mode).

Controls:
- **UseBestSettings**: sets the controls below to the best settings for this scene (see above).
- **Alpha**: the panels' opacity (0 invisible, 1 opaque).
- **BlendMode**: how a panel's color is combined with what is already drawn behind it: Normal (`color·α + behind·(1−α)`), Additive (adds light), Subtractive and Multiply.
- **DepthTest**: when on, a panel's pixels behind something already drawn are skipped.
- **DepthWrite**: when on, a panel records its depth, so anything drawn *after* it and behind it is skipped.
- **SortObjects**: when on, the renderer sorts transparent objects from farthest to nearest before drawing them.
- **RenderOrder**: sets each panel's `renderOrder` ("All 0", "Red first", "Blue first"). It only has an effect when SortObjects is on.

Things to try:
- **DepthWrite on, SortObjects off**: the panels are drawn in the order they were added (red, green, blue). Red writes its depth first, so where the green and blue panels are behind red they are skipped: you can't see them through it.
- **DepthWrite off, SortObjects off, Normal blending**: everything shows, but the colors where panels overlap are mixed in the wrong order (normal blending depends on order).
- **SortObjects on**: the panels are drawn back to front, and the overlaps look right from the front. Orbit around behind them: the order follows the camera.
- **SortObjects on, RenderOrder "Red first"**: `renderOrder` wins over distance, and the overlaps are wrong again.
- **DepthTest off**: the panels are drawn even where the bot is in front of them.
- **Additive blending**: the order no longer matters (adding is commutative).

Things to look at:
- **Marking the ground and bot opaque** (`initScene`): without `material.transparent = false`, they would count as transparent too. With SortObjects on, the ground (whose center is nearer the camera than the green and blue panels') would then be drawn after those panels and, with DepthWrite on, disappear behind them.
- **Material settings** (`TransparencySceneController.applyTransparencySettings`): `setBlendingMode`, `depthTest` and `depthWrite` are settings of the material, so they apply to every panel that shares it; `signalMaterialUpdate()` tells the views.
- **Node settings**: `renderOrder` belongs to each node.
- **Renderer settings**: `this.renderer.sortObjects` belongs to the window's renderer, so the controller sets it. AniGraph's 3D scenes start with it off.
- **Vertex colors with alpha** (`nodes/ColorPanelModel.ts`): the `rgba` shader outputs each pixel's interpolated vertex color; changing the alpha rewrites the vertex colors.

Not included: correct transparency for large or intersecting surfaces (sorting by object center fails when objects overlap in depth), and order-independent transparency.

## Contents:
- [./nodes](./nodes/README.md): The colored panel node.
- [./TransparencySceneModel.ts](./TransparencySceneModel.ts): The controls, the ground, the bot and the three panels with their shared material.
- [./TransparencySceneController.ts](./TransparencySceneController.ts): The model→view specs, and applying the controls to the material, the panels' render order and the renderer.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
