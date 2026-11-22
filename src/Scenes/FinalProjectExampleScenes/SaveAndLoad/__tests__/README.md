# __tests__

Tests for the SaveAndLoad scene. Run them with `CI=true npx craco test --watchAll=false src/Scenes/FinalProjectExampleScenes/SaveAndLoad`.

## Contents:
- [./LevelFile.test.ts](./LevelFile.test.ts): Saves a small level and loads it back without a browser: same classes, transforms, sizes and geometry; materials of the right class with their textures, reusing the textures loaded under the same names; shared materials still shared; save → load → save gives the same file; loading before the shader model is registered fails; a file that isn't a level is rejected.
