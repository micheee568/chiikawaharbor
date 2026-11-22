import {
    ACameraModel3D,
    AppState,
    ARenderContext,
    AssetManager,
    Color,
    NodeTransform3D,
    V3,
} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {
    ExampleCharacterMaterial,
    ExampleCirclingBotModel,
    ExampleOrbitParticlesModel,
    ExampleTerrainModel,
} from "../common";

/** Names of this scene's control-panel entries. */
export const TwoViewsControls = {
    ShowSpheresOnMap: "ShowSpheresOnMap",
};

/**
 * # TwoViews: the scene model
 *
 * One scene, seen by two cameras: the main camera (left half of the canvas, moved with the Debug mode) and an
 * overhead **map camera** (right half). The scene has a ground, three bots walking around circles, and a ring of
 * spheres orbiting one of them.
 *
 * The model doesn't know how it will be drawn; the controller decides that. The model's one extra job is to give
 * both cameras the right shape when the canvas is resized ({@link onContextResize}): each camera fills half the
 * canvas, so its aspect ratio is half the canvas's.
 */
export class TwoViewsSceneModel extends ASceneModel3D {
    /** The overhead camera for the map (right half of the canvas). */
    mapCamera!: ACameraModel3D;
    /** The ring of spheres. The map's render pass can leave it out with a view filter. */
    spheres!: ExampleOrbitParticlesModel;

    initAppState(appState: AppState): void {
        appState.addCheckboxControl(TwoViewsControls.ShowSpheresOnMap, false);
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        await ExampleOrbitParticlesModel.LoadShaderModel();
        await AssetManager.loadTexture("./images/terrain/soil1.jpeg", "ground");
        await AssetManager.loadTexture("./images/catfaces/catface03.jpeg", "botFace");
        await AssetManager.loadTexture("./images/catfaces/catface01.jpeg", "otherBotFace");
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -12, 6), V3(0, 0, 0.5), V3(0, 0, 1)));

        // The map camera looks straight down from above. Looking straight down, "up" in its picture has to be
        // given some other way: here +y (north) is up on the map. Like every camera a pass uses, it must be in the
        // scene graph.
        this.mapCamera = ACameraModel3D.CreatePerspectiveFOV(Math.PI / 4, 1.0);
        this.mapCamera.setPose(NodeTransform3D.LookAt(V3(0, 0, 40), V3(0, 0, 0), V3(0, 1, 0)));
        this.addNode(this.mapCamera);
    }

    initScene(): void {
        this.addViewLight();
        this.addNode(ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 16, 16, 1));

        const bots = [
            ExampleCirclingBotModel.CreateCircling(AssetManager.getTexture("botFace"), 1.0, 5, 0.04, 0),
            ExampleCirclingBotModel.CreateCircling(AssetManager.getTexture("otherBotFace"), 0.8, 3, -0.06, Math.PI / 2),
            ExampleCirclingBotModel.CreateCircling(AssetManager.getTexture("otherBotFace"), 0.6, 6.5, 0.03, Math.PI),
        ];
        bots.forEach(bot => this.addNode(bot));

        // A ring of spheres orbiting the first bot (a child of it, so it moves with it).
        this.spheres = new ExampleOrbitParticlesModel(6, 0.12, Color.FromString("#66ddff"));
        this.spheres.orbitRadius = 1.1;
        this.spheres.orbitHeight = 1.4;
        bots[0].addChild(this.spheres);
    }

    /**
     * Called when the canvas changes size. By default only the main camera is resized, to the whole canvas's shape.
     * Here each camera draws into half of the canvas (side by side), so both get half the width.
     */
    onContextResize(context: ARenderContext): void {
        const shape = context.getShape();
        if (this.cameraModel) {
            this.camera.onCanvasResize(shape.x / 2, shape.y);
        }
        if (this.mapCamera) {
            this.mapCamera.camera.onCanvasResize(shape.x / 2, shape.y);
        }
    }

    /** Steps every node, children included. */
    timeUpdate(t: number): void {
        for (const node of this.getNodeModels()) {
            node.timeUpdate(t);
        }
    }
}
