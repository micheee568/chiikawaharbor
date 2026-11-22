import {AppState, AssetManager, NodeTransform3D, V3} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {ExampleBotModel, ExampleCharacterMaterial, ExampleTerrainModel} from "../common";

/**
 * Names of this scene's control-panel entries. The controller reads them; the model only creates them, because
 * controls belong in `initAppState`.
 */
export const PostProcessingControls = {
    /** How many times the warp is applied (0 shows the scene unchanged). */
    WarpPasses: "WarpPasses",
    /** The warp shader's uniforms (same names as the controls). */
    WarpAmount: "warpAmount",
    WarpWaves: "warpWaves",
    /** The display shader's uniform. */
    Grayscale: "grayscale",
};

/** The most warp passes the controller creates. */
export const MAX_WARP_PASSES = 3;

/**
 * # PostProcessing: the scene model
 *
 * An ordinary scene (a ground and a grid of bots) with nothing special about it: the post-processing happens entirely
 * in the controller's render passes, which draw this scene into a texture and then change the image. So the same
 * passes would work with any scene model.
 */
export class PostProcessingSceneModel extends ASceneModel3D {
    initAppState(appState: AppState): void {
        const C = PostProcessingControls;
        appState.addSliderIfMissing(C.WarpPasses, 1, 0, MAX_WARP_PASSES, 1);
        appState.addSliderIfMissing(C.WarpAmount, 0.015, 0, 0.05, 0.0005);
        appState.addSliderIfMissing(C.WarpWaves, 6, 0, 30, 0.1);
        appState.addCheckboxControl(C.Grayscale, false);
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        await AssetManager.loadTexture("./images/terrain/soil1.jpeg", "ground");
        await AssetManager.loadTexture("./images/catfaces/catface03.jpeg", "botFace");
        await AssetManager.loadTexture("./images/catfaces/catface01.jpeg", "otherBotFace");
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -9, 4), V3(0, 0, 1), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        this.addNode(ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 16, 16, 1));
        // A 3×3 grid of bots: lots of straight vertical edges, which make the warp easy to see.
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                const face = (i + j) % 2 === 0 ? "botFace" : "otherBotFace";
                const bot = ExampleBotModel.Create(AssetManager.getTexture(face), 1.0);
                bot.placeAt(V3(2.2 * i, 2.2 * j, 0));
                this.addNode(bot);
            }
        }
    }

    timeUpdate(t: number): void {
        for (const node of this.getNodeModels()) {
            node.timeUpdate(t);
        }
    }
}
