# SaveAndLoad

Saving a level to a JSON file and loading it back: a tiny level editor.

**What you see:** a gray ground with a few stone walls and cat-face bots on it. Click the ground to place another piece. Then save the level, clear it, and load it back: the same pieces come back in the same places. Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly (the interaction mode "Place" is the Debug mode plus clicking).

Controls:
- **Kind**: what a click places, a Bot (a cube with the next cat face) or a Wall (a stone slab).
- **Size** and **Heading**: the size and the turn (in degrees, counterclockwise seen from above) of the next piece.
- **SaveToFile**: downloads the level as `level.json`.
- **LoadFromFile**: pick a saved level file; it replaces the current level. (A file that isn't a level is ignored, with a message in the browser console.)
- **Clear**: removes every piece.
- **SaveToBrowser** / **LoadFromBrowser**: the same, but kept in the browser (`localStorage`, one slot) instead of a file. It stays until the site's data is cleared, and only in that browser.

Things to look at:
- **Saving and loading** (`LevelFile.ts`): `ASerializableToJSON(object)` turns everything reachable from `object` into JSON text, and `ASerializableFromJSON(text)` rebuilds it. The scene saves just the level (the placed pieces and the materials they're made with, `SaveAndLoadSceneModel.level`), not the whole scene model: the ground, lights and camera are made the same way every time. Open a saved `level.json` in a text editor to see what's in it.
- **`@ASerializable` names** (`nodes/`): every class whose objects are saved needs its own `@ASerializable("unique.name")`. The file stores that name with each object, and loading uses it to rebuild an object of the same class. A subclass needs its own name too (`LevelBotModel` adds nothing else): without one, it isn't recognized and is saved as a plain object. Because saved files contain the names, don't rename a class once you have files you want to keep.
- **What a node saves** (`nodes/LevelPieceModel.ts`): its state, meaning its `@AObjectState` fields (transform, visibility, uid), plus any plain field marked `@ASerializableField` (here `size` and `pieceMaterial`). Nothing else is saved, not even its geometry or its current material.
- **Save the recipe, not the result**: a piece saves its `size`, and its `fromJSON` (which loading calls to make each piece) rebuilds the vertices with `build()`. Files stay small, and if you later change how a piece is built, old levels get the change.
- **Materials and textures are saved by reference.** A material is saved as the *name* of its shader model plus its own uniform values and textures; a texture as its name and file path. Loading looks the shader model up by name, so **register it in `PreloadAssets` before loading a level**: `AssetManager.addShaderMaterialModel("blinnphong", ABlinnPhongShaderModel)`. (`ABlinnPhongShaderModel.CreateModel(...)` alone makes a model without registering it.) A saved texture whose name and path match one loaded with `AssetManager.loadTexture(path, name)` is reused, so a loaded level shares the textures `PreloadAssets` loaded; any other texture is loaded again from its path (and appears a moment after the pieces).
- **Shared materials stay shared.** All bots with the same face share one material, and all walls share another. Saving writes each shared object once and refers to it after that (`"_aserial_ref"` in the file), so after loading the pieces share them again. The level also saves its palette (the materials new pieces get), so pieces placed after loading share materials with the loaded ones.
- **Replacing a level** (`loadLevelFromJSON`): it reads the whole file first, and only then clears the current level and adds the loaded pieces with `addNode`. The model→view specs give them views, as for any new node. `clearLevel` removes pieces with `release()`; it leaves their materials alone, because other pieces still use them. Loaded nodes keep the `uid` they were saved with, and the scene keeps track of nodes by uid, so never have two loaded copies of the same saved node in the scene at once (clear the old level first, as here). (In general, `setMaterial` releases a node's previous material, so don't swap out a material other nodes share.)
- **Files in the browser**: `DownloadTextFile` (in the scene model) starts a download, and the control panel's file picker (`appState.addFilePickerControl(name, onFile, options)`) hands you a `File`; `await file.text()` reads it.
- **Old files after you change a class**: if you change what a class saves (rename or restructure a field), files saved before won't match. Every `AObject` class has a version number, `static AObjectVersion` (1 unless you change it), which is saved with each object. To keep old files loading, raise it in your class (`static AObjectVersion = 2;`) and add `static migrate(oldVersion, data)`, which receives the old saved data and returns it in the new shape. Adding a new field with a default value needs nothing: old files just keep the default.

Not included: undo and redo; selecting, moving or deleting single pieces; versioning of the level format beyond the engine's per-class version; saving the whole scene (camera, lights, terrain); saving to a server or sharing levels online.

## Contents:
- [./nodes](./nodes/README.md): The level pieces (a base class, the bot and the wall) and the view that draws them.
- [./__tests__](./__tests__/README.md): Saves a level and loads it back without a browser.
- [./LevelFile.ts](./LevelFile.ts): What a level holds (`LevelData`, `LevelPalette`), and turning a level into JSON and back (`SaveLevelToJSON`, `LoadLevelFromJSON`).
- [./SaveAndLoadSceneModel.ts](./SaveAndLoadSceneModel.ts): The controls, preloading (registering the shader model), the starting level, placing pieces, clearing, and saving and loading with files and `localStorage`.
- [./SaveAndLoadSceneController.ts](./SaveAndLoadSceneController.ts): The model→view specs and the Place mode (click the ground to place a piece).
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
