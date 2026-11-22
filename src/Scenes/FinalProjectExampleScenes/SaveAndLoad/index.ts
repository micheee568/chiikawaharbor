import {SaveAndLoadSceneModel} from "./SaveAndLoadSceneModel";
import {SaveAndLoadSceneController} from "./SaveAndLoadSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const SaveAndLoad = {
    SceneModelClass: SaveAndLoadSceneModel,
    SceneControllerClass: SaveAndLoadSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Save and Load",
        summary: "A tiny level editor: click the ground to place cat-face bots and stone walls, then save the level to a JSON file (or the browser) and load it back.",
        details: [
            {
                heading: "What gets saved",
                paragraphs: [
                    "`ASerializableToJSON(level)` writes every object it can reach from `level`. Each object whose class has an `@ASerializable(\"name\")` is written with that name, and loading (`ASerializableFromJSON`) uses the name to rebuild an object of the same class. Every class you save needs its own unique name, subclasses included; don't rename it once you have saved files.",
                    "A node model saves its state (`@AObjectState` fields: its transform, its visibility, its uid) and any field you mark with `@ASerializableField`. Here each piece saves its `size` and its material. Its geometry isn't saved: the piece's `fromJSON` rebuilds it from `size` when it loads.",
                    "A material is saved as the name of its shader model plus its own uniform values and textures, and a texture as its name and file path (loading reuses a texture already loaded under that name from that path). So register shader models by name in `PreloadAssets` (`AssetManager.addShaderMaterialModel`) before loading a level. A material shared by several pieces is written once, and the others point to it, so they share it again after loading.",
                ],
            },
        ],
        features: [
            "Saving model objects with `ASerializableToJSON` and loading them with `ASerializableFromJSON`",
            "`@ASerializable` names on every saved class, and `@ASerializableField` to save a plain field",
            "Saving the recipe (a size) and rebuilding geometry in `fromJSON`",
            "Materials and textures saved by reference (shader model name, texture name and path); shared materials stay shared",
            "Downloading a file, picking one with the control panel's file picker, and `localStorage`",
        ],
        controls: [
            "Click the ground to place the selected Kind (Bot or Wall) with the chosen Size and Heading",
            "SaveToFile downloads `level.json`; LoadFromFile loads a saved level, replacing the current one",
            "Clear removes every piece; SaveToBrowser and LoadFromBrowser use one slot in the browser",
            "Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly",
        ],
    },
};
export default SaveAndLoad;
