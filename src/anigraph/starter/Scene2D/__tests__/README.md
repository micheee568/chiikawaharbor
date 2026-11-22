# Scene2D tests

Jest tests for the 2D (Three.js) starter scene classes.

## Contents:
- [./ASceneModel2DCamera.test.ts](./ASceneModel2DCamera.test.ts): `ASceneModel2D.cameraModel` is typed as `ACameraModel2D` (so `this.cameraModel.prsa` compiles without a cast) and shares its storage with the base `ASceneModel.cameraModel` accessor, in both directions.
- [./ASceneController2DFrame.test.ts](./ASceneController2DFrame.test.ts): The default frame callback of `ASceneController2D` updates the controller, then clears and renders, and does not step the model (the app state's frame loop does).
