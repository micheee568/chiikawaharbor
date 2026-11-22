# NodesAndModels

The building blocks of a scene: custom node classes, the model→view specs that pair them with views, a hierarchy of nodes, 3D models loaded from files, the two ways a node can store its transform, and adding nodes while the scene runs.

**What you see:** four loaded models at the back (Lab Cat, a rubber duck, a dragon and a cat) turning slowly in place, and a chain of cat-face bots in front, each circling the one before it. **Click the ground** to add a bot there. Drag to orbit the camera, scroll to zoom, W/A/S/D/R/F to fly. **ChainSpeed** speeds up, slows or reverses the chain.

Things to look at:
- **Model→view specs** (`NodesAndModelsSceneController.initModelViewSpecs`): every model class in the scene is paired with a view class. `ChainBotModel` extends `ExampleBotModel` but has its own `@ASerializable` name, so it needs its own entry, even though it reuses the same view.
- **A hierarchy** (`initChain`): each link is added with `parent.addChild(link)`, and its transform is relative to its parent. Each link only circles its parent, but the motions add up down the chain. The top of the chain is an `AGroupNodeModel3D`, an invisible node that just holds a transform.
- **Stepping every node** (`timeUpdate`): `getNodeModels()` lists every node in the scene, children included. Nodes don't step their children for you.
- **Loading models** (`PreloadAssets`): by a registered name with `loadModelAsset` (Lab Cat .obj with a texture atlas, the cat .glb, the dragon .ply with per-vertex colors), or by path with `load3DModel` plus `loadTexture` (the duck). Then `createModelFromAsset` makes a node from a loaded model (`createLoaded`).
- **PRSA vs. Mat4** (`nodes/SpinningLoadedModel.ts`): Lab Cat's transform is a `NodeTransform3D` edited through `prsa`; the duck's is a `Mat4` built as `T * R * S`. They turn the same way.
- **Adding nodes on click** (`ClickToAddMode` in the controller): a subclass of the Debug mode that also handles `onClick`, finds the ground point under the cursor (`GroundPointAtCursor` in `../common`) and calls the scene model's `addBotAt`.

Not included: animation rigs (skeletal animation of loaded characters).

## Contents:
- [./nodes](./nodes/README.md): The scene's own node classes: a chain link that circles its parent, and a loaded model that turns in place (with PRSA or Mat4 transforms).
- [./NodesAndModelsSceneModel.ts](./NodesAndModelsSceneModel.ts): Loads the models and textures, builds the ground, chain and loaded models, adds bots on request, and steps every node.
- [./NodesAndModelsSceneController.ts](./NodesAndModelsSceneController.ts): The model→view specs, the skybox, and the click-to-add mode.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
