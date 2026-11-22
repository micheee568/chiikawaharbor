import {
    ACameraModel3D,
    AMeshModel3D,
    AppState,
    AssetManager,
    GetAppState,
    NodeTransform3D,
    V3,
    VertexArray3D,
} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {ExampleBotModel, ExampleCharacterMaterial, ExampleTerrainModel} from "../common";
import {PacingBotModel, ScreenModel} from "./nodes";

/** Names of this scene's control-panel entries. */
const Controls = {
    CameraAngle: "CameraAngle",
    FollowBot: "FollowBot",
    ShowUVs: "ShowUVs",
};

/**
 * The size of the second camera's picture, in pixels. The camera's aspect ratio and the screen's shape use the same
 * 16:9 ratio, so the picture isn't stretched anywhere.
 */
export const TV_PICTURE_WIDTH = 1024;
export const TV_PICTURE_HEIGHT = 576;
const TV_ASPECT = TV_PICTURE_WIDTH / TV_PICTURE_HEIGHT;

/**
 * # RenderToTexture: the scene model
 *
 * Builds the things the two cameras see: a ground, a bot pacing back and forth, two bots standing still, a **second
 * camera** (`tvCamera`) with a small box showing where it is, and a **screen** that will show that camera's picture.
 * The controller adds the render pass that draws the scene through `tvCamera` into a texture, and puts that texture
 * on the screen.
 *
 * The second camera is placed by the **CameraAngle** slider (it moves around a circle) and, if **FollowBot** is on,
 * turns to look at the pacing bot. That aiming happens in {@link aimTVCamera}, which the controller's pass calls just
 * before it draws (its `beforeRender` hook), so the camera always points at where the bot is in this frame.
 */
export class RenderToTextureSceneModel extends ASceneModel3D {
    /** The second camera. Its picture is drawn into a texture, not on the canvas. */
    tvCamera!: ACameraModel3D;
    /** A small white box at the second camera's position, so you can see where it is. Hidden from the camera's own pass. */
    tvCameraBody!: AMeshModel3D;
    /** The screen that shows the second camera's picture. */
    screen!: ScreenModel;
    /** The bot the second camera can follow. */
    pacingBot!: PacingBotModel;

    initAppState(appState: AppState): void {
        appState.addSliderIfMissing(Controls.CameraAngle, -60, -180, 180, 1);
        appState.addCheckboxControl(Controls.FollowBot, true);
        appState.addCheckboxControl(Controls.ShowUVs, false);
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        await ScreenModel.LoadShaderModel();
        await AssetManager.loadTexture("./images/terrain/soil1.jpeg", "ground");
        await AssetManager.loadTexture("./images/catfaces/catface03.jpeg", "botFace");
        await AssetManager.loadTexture("./images/catfaces/catface01.jpeg", "otherBotFace");
    }

    initCamera(): void {
        // The main camera: the one you control with the Debug mode, drawn on the canvas.
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -11, 5), V3(0, 0, 1.2), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        this.addNode(ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 16, 16, 1));

        this.pacingBot = PacingBotModel.CreatePacing(AssetManager.getTexture("botFace"), 0.8);
        this.addNode(this.pacingBot);
        const standingBot1 = ExampleBotModel.Create(AssetManager.getTexture("otherBotFace"), 1.2);
        standingBot1.placeAt(V3(-2.5, 2, 0));
        this.addNode(standingBot1);
        const standingBot2 = ExampleBotModel.Create(AssetManager.getTexture("otherBotFace"), 0.6);
        standingBot2.placeAt(V3(2.5, -2, 0));
        this.addNode(standingBot2);

        // The screen: 16:9 like the picture it shows, standing at the back of the scene and facing the main camera.
        this.screen = ScreenModel.CreateScreen(8, 8 / TV_ASPECT, 0.3);
        this.screen.prsa.position = V3(0, 7, 0);
        this.addNode(this.screen);

        // The second camera. Like the main camera it must be in the scene graph: the render pass finds its view
        // there. Its aspect ratio is fixed at 16:9, the shape of the texture it draws into. (Only the main camera
        // is resized with the canvas.) Near and far planes close together make its depth texture easier to read in
        // the debug view.
        this.tvCamera = ACameraModel3D.CreatePerspectiveFOV(Math.PI / 4, TV_ASPECT, 0.5, 30);
        this.addNode(this.tvCamera);

        // A small white box that shows where the camera is. `aimTVCamera` gives it the camera's pose. (A camera looks
        // down its own −z axis, so the box sits mostly behind the camera's position, along +z.)
        this.tvCameraBody = new AMeshModel3D();
        this.tvCameraBody.setVerts(VertexArray3D.Box3D(V3(-0.3, -0.25, -0.1), V3(0.3, 0.25, 0.5)));
        this.tvCameraBody.setMaterial(ExampleCharacterMaterial.Create(undefined));
        this.addNode(this.tvCameraBody);

        this.subscribeToAppState(Controls.ShowUVs, (v: boolean) => this.screen.setShowUVs(v));
        this.screen.setShowUVs(GetAppState().getState(Controls.ShowUVs));
        this.aimTVCamera();
    }

    /**
     * Places the second camera on a circle around the scene (angle from the **CameraAngle** slider), and points it at
     * the pacing bot if **FollowBot** is on, otherwise at the middle of the scene. The controller's render pass calls
     * this just before it draws (`beforeRender`).
     */
    aimTVCamera() {
        const angle = GetAppState().getState(Controls.CameraAngle) * Math.PI / 180;
        const eye = V3(Math.cos(angle), Math.sin(angle), 0).times(5).plus(V3(0, 0, 3));
        const followBot = GetAppState().getState(Controls.FollowBot);
        const target = followBot ? this.pacingBot.prsa.position.plus(V3(0, 0, 0.4)) : V3(0, 0, 0.5);
        // `LookAt(eye, target, up)` builds a camera pose. Setting it on the camera node moves the camera; the body
        // gets the same pose.
        const pose = NodeTransform3D.LookAt(eye, target, V3(0, 0, 1));
        this.tvCamera.setPose(pose);
        this.tvCameraBody.setTransform(pose.clone());
    }

    /** Steps every node (the pacing bot moves on its own schedule). */
    timeUpdate(t: number): void {
        for (const node of this.getNodeModels()) {
            node.timeUpdate(t);
        }
    }
}
