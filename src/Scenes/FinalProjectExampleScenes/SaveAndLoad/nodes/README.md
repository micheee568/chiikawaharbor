# nodes

The pieces you place in the SaveAndLoad scene, and the view that draws them. Each piece class has its own
`@ASerializable` name, so a saved piece loads back as the same class.

## Contents:
- [./LevelPieceModel.ts](./LevelPieceModel.ts): The base class: a box with a material. Saves its `size` and material with `@ASerializableField`, and rebuilds its geometry after loading (`fromJSON` → `build`).
- [./LevelBotModel.ts](./LevelBotModel.ts): A bot (a cube with a cat face); only its own `@ASerializable` name differs from the base class.
- [./LevelWallModel.ts](./LevelWallModel.ts): A wall segment; changes only the shape (`makeVerts`).
- [./LevelPieceView.ts](./LevelPieceView.ts): Draws any piece as one triangle mesh.
- [./index.ts](./index.ts): Exports the classes above.
