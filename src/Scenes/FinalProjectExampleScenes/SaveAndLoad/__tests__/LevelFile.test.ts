/**
 * Saves a small level and loads it back (no browser or GPU needed): the pieces come back as the same classes, in the
 * same places, with their geometry rebuilt, and materials that were shared are shared again.
 */
import {AssetManager, ATexture, V3, ValidateSerializableGraph} from "../../../../anigraph";
import {ABlinnPhongShaderModel, BlinnPhongMaterial} from "../../../../anigraph/rendering/shadermodels";
import {LevelBotModel, LevelPieceModel, LevelWallModel} from "../nodes";
import {LevelData, LoadLevelFromJSON, SaveLevelToJSON} from "../LevelFile";

/**
 * The scene registers the engine's "blinnphong" shader model by name in `PreloadAssets`. Tests can't load shader
 * files, so this registers the same kind of model with stand-in shader source under the same name.
 */
function registerShaderModel(): ABlinnPhongShaderModel {
    const model = new ABlinnPhongShaderModel("blinnphong");
    // @ts-ignore -- stand-in shader source; nothing here compiles shaders.
    model._shaderSource = {vertexSource: "void main(){}", fragSource: "void main(){}"};
    AssetManager.materials.materials["blinnphong"] = model;
    return model;
}

function makeLevel(): LevelData {
    const model = registerShaderModel();
    // Like `AssetManager.loadTexture(path, name)` in the scene's `PreloadAssets`: a texture stored under its name.
    const textured = (path: string, name: string) => {
        const texture = new ATexture(path, name);
        AssetManager._textures[name] = texture;
        const material = model.CreateMaterial();
        material.setTexture("diffuse", texture);
        return material;
    };
    const palette = {
        botFaces: [textured("./images/catfaces/catface01.jpeg", "catface0"),
            textured("./images/catfaces/catface02.jpeg", "catface1")],
        wall: textured("./images/terrain/sandstone.jpeg", "wall"),
    };
    const pieces: LevelPieceModel[] = [];
    const add = (piece: LevelPieceModel, x: number, y: number, heading: number) => {
        piece.placeAt(V3(x, y, 0), heading);
        pieces.push(piece);
    };
    add(LevelBotModel.Create(palette.botFaces[0], 0.5), 1, 2, 0);
    add(LevelBotModel.Create(palette.botFaces[1], 0.8), -1, 0.5, Math.PI / 6);
    add(LevelBotModel.Create(palette.botFaces[0], 0.6), 3, -2, Math.PI);
    add(LevelWallModel.Create(palette.wall, 1), 0, -3, Math.PI / 2);
    add(LevelWallModel.Create(palette.wall, 1.5), -2, -2, Math.PI / 4);
    return {palette, pieces};
}

describe("SaveAndLoad level file", () => {
    test("the level has nothing the serializer can't handle", () => {
        expect(ValidateSerializableGraph(makeLevel())).toEqual([]);
    });

    test("pieces come back as the same classes, in the same places, with the same sizes and geometry", () => {
        const level = makeLevel();
        const loaded = LoadLevelFromJSON(SaveLevelToJSON(level));
        expect(loaded.pieces.length).toBe(level.pieces.length);
        level.pieces.forEach((original, i) => {
            const piece = loaded.pieces[i];
            expect(piece).not.toBe(original);
            expect(piece.constructor).toBe(original.constructor);
            expect(piece.size).toBe(original.size);
            // Same transform (position and heading).
            expect(piece.transform.getMat4().elements).toEqual(original.transform.getMat4().elements);
            // Geometry isn't saved; `fromJSON` rebuilt it from `size`.
            expect(piece.verts.nVerts).toBe(original.verts.nVerts);
            expect(piece.verts.position.elements).toEqual(original.verts.position.elements);
            // The node's material is the saved one.
            expect(piece.material).toBe(piece.pieceMaterial);
        });
    });

    test("materials come back as their shader model's class, with their textures", () => {
        const level = makeLevel();
        const loaded = LoadLevelFromJSON(SaveLevelToJSON(level));
        const wall = loaded.palette.wall;
        expect(wall).toBeInstanceOf(BlinnPhongMaterial);
        expect(wall.model).toBe(AssetManager.materials.getMaterialModel("blinnphong"));
        expect(wall.getTexture("diffuse")).toBeInstanceOf(ATexture);
        expect(wall.getTexture("diffuse")?.name).toBe("wall");
        // @ts-ignore -- _url is state, readable on the instance.
        expect(wall.getTexture("diffuse")?._url).toBe("./images/terrain/sandstone.jpeg");
        expect(wall.getUniformValue("specular")).toBeCloseTo(level.palette.wall.getUniformValue("specular"));
    });

    test("shared materials are still shared, by the pieces and the palette", () => {
        const level = makeLevel();
        const json = SaveLevelToJSON(level);
        // The wall material is written in full once; every other use is a reference.
        expect((json.match(/"_aserial_class_id": "BlinnPhongMaterial"/g) ?? []).length).toBe(3);

        const {palette, pieces} = LoadLevelFromJSON(json);
        const [bot0, bot1, bot2, wall0, wall1] = pieces;
        expect(bot0.pieceMaterial).toBe(palette.botFaces[0]);
        expect(bot2.pieceMaterial).toBe(palette.botFaces[0]);
        expect(bot1.pieceMaterial).toBe(palette.botFaces[1]);
        expect(bot0.pieceMaterial).not.toBe(bot1.pieceMaterial);
        expect(wall0.pieceMaterial).toBe(palette.wall);
        expect(wall1.pieceMaterial).toBe(palette.wall);
    });

    test("loaded materials use the textures already loaded under the same names", () => {
        const level = makeLevel();
        const loaded = LoadLevelFromJSON(SaveLevelToJSON(level));
        expect(loaded.palette.wall.getTexture("diffuse")).toBe(AssetManager.getTexture("wall"));
        expect(loaded.palette.botFaces[1].getTexture("diffuse")).toBe(AssetManager.getTexture("catface1"));
    });

    test("saving a loaded level gives the same file", () => {
        const json = SaveLevelToJSON(makeLevel());
        expect(SaveLevelToJSON(LoadLevelFromJSON(json))).toBe(json);
    });

    test("loading before the shader model is registered fails (so register it in PreloadAssets)", () => {
        const json = SaveLevelToJSON(makeLevel());
        delete AssetManager.materials.materials["blinnphong"];
        const warn = jest.spyOn(console, "warn").mockImplementation(() => {
        });
        try {
            // The engine warns that no model is registered under the saved name, then can't set the texture.
            expect(() => LoadLevelFromJSON(json)).toThrow();
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('no material model registered under "blinnphong"'));
        } finally {
            warn.mockRestore();
        }
    });

    test("loading something that isn't a level throws", () => {
        expect(() => LoadLevelFromJSON("not json")).toThrow();
        expect(() => LoadLevelFromJSON(JSON.stringify({hello: "world"}))).toThrow(/isn't a saved level/);
        expect(() => LoadLevelFromJSON(JSON.stringify({palette: {}, pieces: [1]}))).toThrow(/isn't a level piece/);
    });
});
