import {
    AppState,
    AShaderMaterial,
    AssetManager,
    Color,
    GetAppState,
    NodeTransform3D,
    V3,
    Vec3,
} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {ABlinnPhongShaderModel} from "../../../anigraph/rendering/shadermodels";
import {ExampleTerrainModel} from "../common";
import {LevelBotModel, LevelPieceModel, LevelWallModel} from "./nodes";
import {LevelData, LevelPalette, LoadLevelFromJSON, SaveLevelToJSON} from "./LevelFile";

/** Names of this scene's control-panel entries. */
const Controls = {
    Kind: "Kind",
    Size: "Size",
    Heading: "Heading",
    SaveToFile: "SaveToFile",
    LoadFromFile: "LoadFromFile",
    Clear: "Clear",
    SaveToBrowser: "SaveToBrowser",
    LoadFromBrowser: "LoadFromBrowser",
};

/** The kinds of piece you can place (the Kind dropdown). */
const Kinds = {Bot: "Bot", Wall: "Wall"};

/** How many cat-face textures there are in `public/images/catfaces/`. */
const N_FACES = 6;

/** The name of the shader model every material in the level uses. Saved materials refer to it by this name. */
const SHADER_MODEL_NAME = "blinnphong";

/** The `localStorage` key of the one level saved in the browser. */
const BROWSER_SLOT_KEY = "fpexamples.saveandload.level";

/**
 * Starts a download of a text file. (The browser asks where to save it, or puts it in Downloads.) Browsers can't write
 * files directly, so this makes a temporary link to the text and clicks it.
 */
function DownloadTextFile(filename: string, text: string) {
    const url = URL.createObjectURL(new Blob([text], {type: "application/json"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * # Save and load: the scene model
 *
 * A tiny level editor. You place pieces (bots and walls) on the ground by clicking (the controller calls `placeAt`),
 * and the control panel's buttons save the level to a file or the browser, load it back, or clear it.
 *
 * What's in a level is `this.level`: the placed pieces and the materials they're made with (see `LevelFile.ts`).
 * Only those are saved. The ground, camera and lights aren't part of the level; they're made the same way every time,
 * in `initScene`.
 */
export class SaveAndLoadSceneModel extends ASceneModel3D {
    ground!: ExampleTerrainModel;
    /** The level: its palette of materials and its placed pieces. */
    level!: LevelData;
    /** Which cat face the next bot gets. */
    nextFace: number = 0;

    initAppState(appState: AppState): void {
        // What the next click places.
        appState.setSelectionControl(Controls.Kind, Kinds.Bot, Object.values(Kinds));
        appState.addSliderIfMissing(Controls.Size, 0.6, 0.2, 1.5, 0.01);
        appState.addSliderIfMissing(Controls.Heading, 0, 0, 360, 15);

        // Saving and loading. Buttons and the file picker take their callbacks directly.
        appState.addButton(Controls.SaveToFile, () => this.saveLevelToFile());
        appState.addFilePickerControl(Controls.LoadFromFile, async (file: File) => {
            // `file.text()` reads the picked file's contents; it takes a moment, so it's `await`ed.
            this.loadLevelFromJSON(await file.text());
        }, {accept: ".json,application/json", buttonText: "Load level file..."});
        appState.addButton(Controls.Clear, () => this.clearLevel());
        appState.addButton(Controls.SaveToBrowser, () => this.saveLevelToBrowser());
        appState.addButton(Controls.LoadFromBrowser, () => this.loadLevelFromBrowser());
    }

    /**
     * **Load everything a saved level can refer to before loading one.** A saved material stores only the *name* of
     * its shader model, and loading looks that name up in `AssetManager`, so the shader model must be registered
     * under that name first: `addShaderMaterialModel(name, ...)` does that. (Making a shader model with
     * `ABlinnPhongShaderModel.CreateModel(...)` alone doesn't register it.) Textures are saved with their name and file
     * path. Loading reuses a texture loaded here under the same name from the same path (so a loaded level shares
     * these textures), and loads any other from its path. The pieces you place by clicking need them too.
     */
    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await AssetManager.addShaderMaterialModel(SHADER_MODEL_NAME, ABlinnPhongShaderModel);

        await AssetManager.loadTexture("./images/terrain/ground01.jpeg", "ground");
        await AssetManager.loadTexture("./images/terrain/pavement-stone-pattern-texture-preview.jpeg", "wall");
        for (let i = 0; i < N_FACES; i++) {
            await AssetManager.loadTexture(`./images/catfaces/catface0${i + 1}.jpeg`, `catface${i}`);
        }
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -9, 7), V3(0, 0, 0), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        this.addPointLight(new NodeTransform3D(V3(-4, -4, 8)), Color.FromRGBA(1, 1, 1, 1), 0.6, 0, 0);

        // A flat ground (the shared terrain with all heights 0). It isn't part of the level.
        this.ground = ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 12, 12, 1);
        this.addNode(this.ground);

        this.level = {palette: this.createPalette(), pieces: []};
        this.addStartingPieces();
    }

    /** A material from the registered shader model, with `textureName`'s texture. */
    createMaterial(textureName: string): AShaderMaterial {
        const material = AssetManager.CreateShaderMaterial(SHADER_MODEL_NAME);
        material.setTexture("diffuse", AssetManager.getTexture(textureName));
        return material;
    }

    /**
     * The materials pieces are made with: one per cat face, and one for walls. Every bot with a given face shares
     * that face's material, and every wall shares the wall material.
     */
    createPalette(): LevelPalette {
        const botFaces: AShaderMaterial[] = [];
        for (let i = 0; i < N_FACES; i++) {
            botFaces.push(this.createMaterial(`catface${i}`));
        }
        return {botFaces, wall: this.createMaterial("wall")};
    }

    /** A small level to start from (so there's something to save right away). */
    addStartingPieces() {
        const deg = Math.PI / 180;
        // Two walls meeting in a corner, and one on its own.
        this.addPiece(LevelWallModel.Create(this.level.palette.wall, 1.2), V3(-1.5, 2.5, 0), 0);
        this.addPiece(LevelWallModel.Create(this.level.palette.wall, 1.2), V3(-2.85, 1.15, 0), 90 * deg);
        this.addPiece(LevelWallModel.Create(this.level.palette.wall, 0.8), V3(2.8, 1.8, 0), -30 * deg);
        for (const [x, y, size, heading] of [[-2, 0.8, 0.8, 30], [0, 0, 0.6, 0], [1.6, -1.2, 0.5, -20], [-0.6, -2.4, 0.7, 45]]) {
            this.addPiece(this.createBot(size), V3(x, y, 0), heading * deg);
        }
    }

    /** A bot with the next cat face. */
    createBot(size: number): LevelBotModel {
        const material = this.level.palette.botFaces[this.nextFace % this.level.palette.botFaces.length];
        this.nextFace++;
        return LevelBotModel.Create(material, size) as LevelBotModel;
    }

    /** Adds `piece` to the scene and the level, standing at `position`, turned `heading` radians. */
    addPiece(piece: LevelPieceModel, position: Vec3, heading: number) {
        piece.placeAt(position, heading);
        this.addNode(piece);
        this.level.pieces.push(piece);
    }

    /**
     * Places a piece of the selected kind, size and heading at ground point `p`. Called by the controller when you
     * click the ground.
     */
    placeAt(p: Vec3) {
        const appState = GetAppState();
        const size: number = appState.getState(Controls.Size) ?? 0.6;
        const heading: number = (appState.getState(Controls.Heading) ?? 0) * Math.PI / 180;
        const piece = appState.getState(Controls.Kind) === Kinds.Wall ?
            LevelWallModel.Create(this.level.palette.wall, size) : this.createBot(size);
        this.addPiece(piece, V3(p.x, p.y, 0), heading);
    }

    /**
     * Removes every placed piece. `release()` takes a node out of the scene (its view goes too) and frees it. The
     * pieces' materials stay: they belong to the palette, and the next pieces use them.
     */
    clearLevel() {
        for (const piece of this.level.pieces) {
            piece.release();
        }
        this.level.pieces = [];
    }

    /** The level as JSON text. */
    saveLevelToJSON(): string {
        return SaveLevelToJSON(this.level);
    }

    /**
     * Replaces the current level with the one in `json`. The text is read completely first, so a file that isn't a
     * level leaves the current level as it is (with a message in the console).
     * @returns whether it loaded
     */
    loadLevelFromJSON(json: string): boolean {
        let loaded: LevelData;
        try {
            loaded = LoadLevelFromJSON(json);
        } catch (e) {
            console.warn(`Couldn't load the level: ${e}`);
            return false;
        }
        // Loaded pieces keep the uids they were saved with, and the scene tracks nodes by uid, so the old pieces
        // (which may be the very same saved pieces) must go before the loaded ones are added.
        this.clearLevel();
        // The loaded palette replaces ours, so pieces placed from now on share materials with the loaded ones.
        this.level = {palette: loaded.palette, pieces: []};
        for (const piece of loaded.pieces) {
            // The loaded pieces already have their transforms; just add them to the scene.
            this.addNode(piece);
            this.level.pieces.push(piece);
        }
        console.log(`Loaded a level with ${loaded.pieces.length} pieces.`);
        return true;
    }

    saveLevelToFile() {
        DownloadTextFile("level.json", this.saveLevelToJSON());
    }

    /**
     * Saves the level in the browser's `localStorage` (text kept per website, until the site's data is cleared). One
     * slot only: saving again replaces it.
     */
    saveLevelToBrowser() {
        window.localStorage.setItem(BROWSER_SLOT_KEY, this.saveLevelToJSON());
        console.log(`Saved a level with ${this.level.pieces.length} pieces in the browser.`);
    }

    loadLevelFromBrowser() {
        const json = window.localStorage.getItem(BROWSER_SLOT_KEY);
        if (json === null) {
            console.warn("There's no level saved in this browser yet (use SaveToBrowser first).");
            return;
        }
        this.loadLevelFromJSON(json);
    }

    /** Steps every node. Nothing in this scene moves on its own, but this is where it would happen. */
    timeUpdate(t: number): void {
        for (const node of this.getNodeModels()) {
            node.timeUpdate(t);
        }
    }
}
