# __tests__

Jest specs for [scene](../README.md) (the starter scene base classes).

## Contents:
- [./SingleModeSceneController.test.ts](./SingleModeSceneController.test.ts): `SingleModeSceneController._beforeInitScene` runs the inherited `_beforeInitScene` (interaction-mode dropdown wiring) and still places the camera at `(0, 0, 10)`; its keyboard interaction listens on `keyboardEventTarget` (the app state's dispatcher), so it hears only keys routed to its window.
- [./ABasicSceneControllerFrame.test.ts](./ABasicSceneControllerFrame.test.ts): the default frame callback (used by the 3D starter) updates the controller, then renders, and does not step the model (the app state's frame loop does).
