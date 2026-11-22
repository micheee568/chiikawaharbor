import {ARenderPass} from "../../../anigraph/scene/ARenderPass";
import {ARenderTarget} from "../../../anigraph/rendering/target/ARenderTarget";
import {ATriangleMeshView} from "../../../anigraph";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {ExampleBotModel, ExampleBotView, ExampleTerrainModel, ExampleTerrainView} from "../common";
import {PacingBotModel, ScreenModel} from "./nodes";
import {RenderToTextureSceneModel, TV_PICTURE_HEIGHT, TV_PICTURE_WIDTH} from "./RenderToTextureSceneModel";

/**
 * # RenderToTexture: the scene controller
 *
 * Every scene gets one render pass automatically: the **main pass**, which draws the scene through the main camera
 * onto the canvas. This controller adds a second pass that runs *before* it:
 *
 * 1. the **"tv" pass** draws the same scene through the model's second camera (`tvCamera`) into a **render target**
 *    (a texture you can draw into) instead of the canvas;
 * 2. the main pass then draws the scene on the canvas, and the screen in the scene shows that texture.
 *
 * It also turns on the **render-target debug view**, which adds a "Show Target" dropdown to the control panel.
 */
export class RenderToTextureSceneController extends ASceneController3D {
    /** The texture the second camera draws into. It also has a depth texture. */
    tvTarget!: ARenderTarget;
    /** The pass that draws the scene through the second camera into `tvTarget`. */
    tvPass!: ARenderPass;

    get model(): RenderToTextureSceneModel {
        return this._model as RenderToTextureSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExampleBotModel, ExampleBotView);
        this.addModelViewSpec(PacingBotModel, ExampleBotView);
        // The screen is a mesh with a material, so the engine's mesh view draws it.
        this.addModelViewSpec(ScreenModel, ATriangleMeshView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    /**
     * Sets up rendering. `super.initRendering()` creates the main pass and runs `initScene`; after that, the model's
     * nodes exist and we can add our own render target and pass.
     */
    async initRendering(): Promise<void> {
        await super.initRendering();

        /**
         * A **render target** is a texture you can draw into. This one has a fixed size, 1024×576 pixels (16:9, the
         * second camera's aspect ratio). Its name ("tv") is how you find it later (`this.getRenderTarget("tv")`) and
         * what the debug view lists. `depth: true` also gives it a **depth texture** (`tvTarget.depthTexture`), which
         * stores how far away each pixel's surface is; the debug view can show it as "tv (depth)". We don't need more
         * than 8 bits per color channel for a picture, so `format: "rgba8"` (a quarter of the default float format's
         * memory).
         */
        this.tvTarget = this.addRenderTarget("tv", {
            width: TV_PICTURE_WIDTH,
            height: TV_PICTURE_HEIGHT,
            depth: true,
            format: "rgba8",
        });

        /**
         * The pass that draws into it:
         * - `sceneView: this.mainSceneView`: the same views the main pass draws (the same scene);
         * - `cameraModel`: the second camera;
         * - `renderTarget`: our texture instead of the canvas;
         * - `hide`: the screen and the camera's own body are left out of *this pass only*. The camera body would fill
         *   the picture, and the screen can't show the texture while that same texture is being drawn into (WebGL
         *   refuses to read and write a texture at once). The models are untouched, so the main pass still draws both.
         * - `beforeRender`: runs just before the pass draws each frame; here it aims the camera.
         *
         * `addRenderPass(pass, 0)` inserts it at the front of the list, so it draws *before* the main pass and the
         * screen shows this frame's picture. (The main pass stays the "main" one, used for picking and the Debug mode.)
         */
        this.tvPass = this.addRenderPass(new ARenderPass({
            name: "tv",
            sceneView: this.mainSceneView,
            cameraModel: this.model.tvCamera,
            renderTarget: this.tvTarget,
            hide: [this.model.screen, this.model.tvCameraBody],
            beforeRender: () => this.model.aimTVCamera(),
        }), 0);

        /** The screen's material shows the target's color texture. */
        this.model.screen.setPicture(this.tvTarget.targetTexture);

        /**
         * The render-target debug view: a **Show Target** dropdown in the control panel that draws any render target
         * (or its depth) over the canvas. Try "tv" and "tv (depth)".
         */
        this.enableRenderTargetDebugView();
    }
}
