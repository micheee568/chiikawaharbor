import {AShaderMaterial, ASerializableFromJSON, ASerializableToJSON} from "../../../anigraph";
import {LevelPieceModel} from "./nodes";

/**
 * The materials new pieces are made with. They're part of the level, so a loaded level keeps sharing them: a bot
 * you place after loading gets the same material as the loaded bots with that face.
 */
export interface LevelPalette {
    /** One material per cat face. All bots with the same face share one material. */
    botFaces: AShaderMaterial[];
    /** The material every wall shares. */
    wall: AShaderMaterial;
}

/**
 * Everything a saved level holds. This is a plain object: only the things inside it that have an `@ASerializable`
 * name (the pieces, materials, textures, transforms) are saved with their class, so that loading rebuilds them as the
 * same classes. The plain object around them comes back as a plain object.
 */
export interface LevelData {
    palette: LevelPalette;
    /** The placed pieces, in the order they were placed. */
    pieces: LevelPieceModel[];
}

/**
 * Turns a level into JSON text.
 *
 * `ASerializableToJSON` walks everything reachable from `level`. Each object of an `@ASerializable` class is written
 * once, as `{"_aserial_class_id": its name, "_aserial_id": "#3", "data": {...}}`; if the same object is reached again
 * (a material shared by several pieces), it's written as `{"_aserial_ref": "#3"}` instead. That's how sharing
 * survives a save and load.
 *
 * Save only what you mean to: here the palette and the pieces, not the whole scene model (which also holds the
 * camera, the lights and the ground, none of which change in this scene).
 */
export function SaveLevelToJSON(level: LevelData): string {
    return ASerializableToJSON({palette: level.palette, pieces: level.pieces});
}

/**
 * Rebuilds a level from text written by {@link SaveLevelToJSON}. It only builds objects; adding the pieces to the
 * scene is up to the caller.
 *
 * Before calling it, the level's **shader models must be registered by name** (`AssetManager.addShaderMaterialModel`
 * in `PreloadAssets`): a saved material holds only its shader model's name, and loading looks that name up. Textures
 * are saved by name and file path; one already loaded under that name from that path (`AssetManager.loadTexture`) is
 * reused, and any other is loaded again from its path.
 *
 * Throws an `Error` if the text isn't JSON, names a class that isn't registered, uses a shader model that isn't
 * registered (after a console warning naming the model), or isn't a level.
 */
export function LoadLevelFromJSON(json: string): LevelData {
    const data = ASerializableFromJSON<any>(json);
    // Check that it's a level before anyone uses it (a file picker lets you pick any JSON file).
    if (!data || !Array.isArray(data.pieces) || !data.palette) {
        throw new Error("This JSON isn't a saved level: it has no \"pieces\" list or no \"palette\".");
    }
    for (const piece of data.pieces) {
        if (!(piece instanceof LevelPieceModel)) {
            throw new Error("This level contains something that isn't a level piece.");
        }
    }
    return data as LevelData;
}
