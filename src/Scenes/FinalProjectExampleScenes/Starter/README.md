# Starter

**The scene to copy when you start your project.** It is as small as it can be while still showing every piece of a 3D scene once: a scene model, a scene controller, one custom node (a model and its view) with its own controls, a light, a skybox, and the Debug camera.

**What you see:** a spinning cube with a picture on it, in front of a star field. **CubeSpinSpeed** sets how fast it spins (negative spins the other way) and **CubeSize** sets its size. Drag to orbit the camera, scroll to zoom, and fly with W/A/S/D and R/F (Debug mode). Shift+P prints the camera's pose to the console.

## How to make your own scene from this one
1. Copy this folder, rename it, and rename the classes in it (`StarterSceneModel` → `MySceneModel`, and so on).
2. Replace `StarterCubeModel`/`StarterCubeView` with your own node models and views. Give every model class `@ASerializable("someUniqueName")` and every view class `@ALabel("someUniqueName")`.
3. For each node model class: add its controls in a `static SetAppState`, load its files in a `static async PreloadAssets`, call both from the scene model, and register its view in the controller's `initModelViewSpecs`.
4. Rewrite the `Description` in `index.ts`: the page shows it above the render window (outside full-window mode).
5. In `src/MainApp.tsx`, make your scene the one uncommented `import AppClasses from "./Scenes/..."` line.

## How the scene is organized
```
StarterSceneController   pairs model classes with view classes, sets the skybox, sets up input (Debug mode)
        │
        ▼
StarterSceneModel        loads assets, creates the camera, a light and the cube; calls the cube's timeUpdate
        │
        ▼
StarterCubeModel         ← the behavior: spins, resizes; owns its controls, shader and texture
   drawn by StarterCubeView (builds the cube's triangles)
```

Things to notice:
- **z is up** in every final project example; the camera's `LookAt` passes `V3(0, 0, 1)` as "up".
- Nothing is visible without a light. `addViewLight()` adds one that stays at the camera.
- The cube's size is an `@AObjectState`, so changing it makes the view's `update()` run, which rebuilds the geometry. The spin only changes the transform (`prsa`), which redraws without rebuilding anything.
- Node `timeUpdate`s aren't called for you: the scene model's `timeUpdate` calls each one.

## Contents:
- [./nodes](./nodes/README.md): The example node: a spinning, textured cube and its view.
- [./StarterSceneModel.ts](./StarterSceneModel.ts): The scene model: controls, assets, camera, light, the cube, and the per-frame update.
- [./StarterSceneController.ts](./StarterSceneController.ts): The scene controller: model→view specs, the skybox, and interaction modes (Debug).
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
