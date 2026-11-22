import {
    AGroupNodeModel3D,
    AppState,
    AssetManager,
    ATexture,
    Color,
    GetAppState,
    NodeTransform3D,
    V3,
    Vec3,
} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {ABlinnPhongShaderModel} from "../../../anigraph/rendering/shadermodels";
import {ExampleBotModel, ExampleCharacterMaterial, ExampleTerrainModel} from "../common";
import {ChainBotModel, SpinningLoadedModel} from "./nodes";

/** Names of this scene's control-panel entries. */
const Controls = {
    ChainSpeed: "ChainSpeed",
};

/** How many cat-face textures there are in `public/images/catfaces/`. */
const N_FACES = 6;

/**
 * # Nodes and models: the scene model
 *
 * Shows the pieces you build a scene from:
 * - **Custom node classes** (in `./nodes` and `../common`): each a model/view pair, with its own `@ASerializable` name.
 * - **A hierarchy**: a chain of bots, each the child of the one before (`initChain`).
 * - **Loaded 3D models** in three file formats, loaded two ways (`PreloadAssets`, `initLoadedModels`).
 * - **PRSA vs. matrix transforms**: two loaded models spin the same way, one with a `NodeTransform3D` and one with a
 *   `Mat4` (see `SpinningLoadedModel`).
 * - **Adding nodes while the scene runs**: clicking the ground adds a bot there (`addBotAt`, called by the
 *   controller).
 */
export class NodesAndModelsSceneModel extends ASceneModel3D {
    ground!: ExampleTerrainModel;
    chainRoot!: AGroupNodeModel3D;
    chain: ChainBotModel[] = [];
    /** Bots added by clicking. */
    addedBots: ExampleBotModel[] = [];

    initAppState(appState: AppState): void {
        appState.addSliderIfMissing(Controls.ChainSpeed, 1, -3, 3, 0.01);
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        // Shaders used by the shared nodes.
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        // The engine's Blinn-Phong shader, for the loaded models.
        await AssetManager.addShaderMaterialModel("blinnphong", ABlinnPhongShaderModel);

        await AssetManager.loadTexture("./images/terrain/ground01.jpeg", "ground");
        for (let i = 0; i < N_FACES; i++) {
            await AssetManager.loadTexture(`./images/catfaces/catface0${i + 1}.jpeg`, `catface${i}`);
        }

        /**
         * **Loading 3D models, way 1: by registered name.** The engine registers some example models (see
         * `anigraph/starter/ExampleAssets.ts`): each name lists a file, its textures, and a transform that fixes its
         * size and orientation. `loadModelAsset(name)` loads the file and its textures.
         * - "LabCat": an .obj file with a texture atlas (an image whose regions the model's uv coordinates point into);
         * - "cat": a .glb (binary glTF) file with a texture;
         * - "dragon": a .ply file with a color stored at every vertex instead of a texture.
         */
        await AssetManager.loadModelAsset("LabCat");
        await AssetManager.loadModelAsset("cat");
        await AssetManager.loadModelAsset("dragon");

        /**
         * **Way 2: by path.** `load3DModel(path, name, transform)` loads any model file and stores it under `name`;
         * the transform (here: scale it down and stand it up, since the file has y up and we use z up) is applied to
         * its geometry. Load its texture separately under the same name, and `createModelFromAsset` uses it as the
         * diffuse texture.
         */
        await AssetManager.load3DModel("./models/obj/duck/10602_Rubber_Duck_v1_L3.obj", "myDuck",
            new NodeTransform3D(V3(), undefined, 0.02));
        await AssetManager.loadTexture("./models/obj/duck/10602_Rubber_Duck_v1_diffuse.jpg", "myDuck");
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -8.5, 4.5), V3(0, 0.5, 0.8), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        // A second light, fixed above the scene. (position, color, intensity, range, decay)
        this.addPointLight(new NodeTransform3D(V3(-3, -3, 8)), Color.FromRGBA(1, 1, 1, 1), 0.6, 0, 0);

        // A flat ground: the shared terrain with all heights 0.
        this.ground = ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 14, 10, 1);
        this.addNode(this.ground);

        this.initChain();
        this.initLoadedModels();
    }

    /** A cat-face texture, cycling through the six. */
    faceTexture(i: number): ATexture {
        return AssetManager.getTexture(`catface${i % N_FACES}`);
    }

    /**
     * Builds the chain: an (invisible) group node at the front of the scene, then five bots, each added as a child of
     * the one before with `parent.addChild(child)`. Each link circles its parent, so the motions add up down the
     * chain.
     */
    initChain() {
        this.chainRoot = new AGroupNodeModel3D();
        this.chainRoot.setTransform(new NodeTransform3D(V3(0, -1.5, 0)));
        this.addNode(this.chainRoot);

        let parent: AGroupNodeModel3D | ChainBotModel = this.chainRoot;
        for (let i = 0; i < 5; i++) {
            // Each link is smaller, closer to its parent, and faster than the one before.
            const link = ChainBotModel.CreateLink(this.faceTexture(i), 0.5 * Math.pow(0.85, i),
                i === 0 ? 0 : 1.5 * Math.pow(0.8, i - 1), 0.1 * (i + 1) * (i % 2 === 0 ? 1 : -1));
            parent.addChild(link);
            this.chain.push(link);
            parent = link;
        }
    }

    /** Creates a `SpinningLoadedModel` from a loaded asset, with a Blinn-Phong material. */
    createLoaded(assetName: string, home: Vec3, size: number, useMatrix: boolean): SpinningLoadedModel {
        const material = AssetManager.CreateShaderMaterial("blinnphong");
        /**
         * `createModelFromAsset` makes a node of the given class from a loaded asset. It sets the asset's textures
         * on the material (as "diffuse"), and turns on vertex colors for assets registered with them (the dragon).
         */
        const model = AssetManager.createModelFromAsset(assetName, SpinningLoadedModel, material) as SpinningLoadedModel;
        model.configure(home, size, 0.08, useMatrix);
        this.addNode(model);
        return model;
    }

    initLoadedModels() {
        // Lab Cat (PRSA) and the duck (Mat4) spin at the same rate, with transforms stored two different ways.
        this.createLoaded("LabCat", V3(-4.5, 2.5, 0), 1.5, false);
        this.createLoaded("myDuck", V3(-1.5, 2.5, 0), 6, true);
        this.createLoaded("dragon", V3(1.5, 2.5, 0), 2, false);
        this.createLoaded("cat", V3(4.5, 2.5, 0), 1.2, false);
    }

    /** Adds a bot standing at ground point `p`. Called by the controller when you click the ground. */
    addBotAt(p: Vec3) {
        const bot = ExampleBotModel.Create(this.faceTexture(this.addedBots.length), 0.4);
        bot.placeAt(V3(p.x, p.y, 0));
        this.addNode(bot);
        this.addedBots.push(bot);
    }

    /**
     * Steps every node. `getNodeModels()` returns every node in the scene, children included, so the chain's links
     * (which are children of other nodes) get their `timeUpdate` too. The chain's speed control scales its time.
     */
    timeUpdate(t: number): void {
        const chainSpeed: number = GetAppState().getState(Controls.ChainSpeed) ?? 1;
        for (const node of this.getNodeModels()) {
            if (node instanceof ChainBotModel) {
                node.timeUpdate(t * chainSpeed);
            } else {
                node.timeUpdate(t);
            }
        }
    }
}
