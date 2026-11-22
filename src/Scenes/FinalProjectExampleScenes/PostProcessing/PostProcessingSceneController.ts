import {AShaderMaterial, AssetManager, GetAppState} from "../../../anigraph";
import {AFullScreenPass} from "../../../anigraph/scene/AFullScreenPass";
import {ARenderTarget} from "../../../anigraph/rendering/target/ARenderTarget";
import {APingPongTarget} from "../../../anigraph/rendering/target/APingPongTarget";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {ExampleBotModel, ExampleBotView, ExampleTerrainModel, ExampleTerrainView} from "../common";
import {MAX_WARP_PASSES, PostProcessingControls, PostProcessingSceneModel} from "./PostProcessingSceneModel";

/** The scene's shaders, all in `public/shaders/examplepost/` (they share one vertex shader). */
const WARP_SHADER = "examplepostwarp";
const DISPLAY_SHADER = "examplepostdisplay";

/**
 * # PostProcessing: the scene controller
 *
 * **Post-processing** means drawing the scene into a texture first, then drawing a changed version of that image on
 * the screen. Here the render passes are, in order:
 *
 * 1. the **main pass** (every scene has one), pointed at the "scene" render target instead of the canvas;
 * 2. up to three **warp passes** (`AFullScreenPass`es), each applying the sine warp to the previous image. They read
 *    and write the two textures of a **ping-pong target**, swapping them after each pass;
 * 3. the **display pass**, which copies the last image to the canvas (in grayscale if you like).
 *
 * The **WarpPasses** slider turns warp passes on or off, and the render-target debug view (Show Target) shows any of
 * the textures.
 */
export class PostProcessingSceneController extends ASceneController3D {
    /** The main pass draws the scene into this texture. */
    sceneTarget!: ARenderTarget;
    /** Two textures ("warped.a" and "warped.b") the warp passes take turns reading and writing. */
    warped!: APingPongTarget;
    warpPasses: AFullScreenPass[] = [];
    displayPass!: AFullScreenPass;

    get model(): PostProcessingSceneModel {
        return this._model as PostProcessingSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExampleBotModel, ExampleBotView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    /**
     * Sets up the passes. `super.initRendering()` creates the main pass and runs `initScene`; then we add ours.
     */
    async initRendering(): Promise<void> {
        await super.initRendering();

        /**
         * Load the two shaders and register a material model for each. Both live in `public/shaders/examplepost/`
         * and share a vertex shader, so we give the file paths (relative to `public/shaders/`) explicitly.
         */
        await AssetManager.loadShaderMaterialModel(WARP_SHADER,
            "examplepost/examplepost.vert.glsl", "examplepost/examplepostwarp.frag.glsl");
        await AssetManager.loadShaderMaterialModel(DISPLAY_SHADER,
            "examplepost/examplepost.vert.glsl", "examplepost/examplepostdisplay.frag.glsl");

        /**
         * Render targets. With a name and no size, a target is **managed**: it matches the canvas's resolution and is
         * resized with the window. An 8-bit color format (`"rgba8"`) is plenty for a picture, and a quarter of the
         * memory of the default float format (which matters on high-resolution screens).
         */
        this.sceneTarget = this.addRenderTarget("scene", {format: "rgba8"});
        /**
         * A **ping-pong target** is a pair of targets used in turn. As a pass's `renderTarget` it draws into one
         * (`write`); as an input it gives the other (`read`); `swap()` exchanges them. A pass can't read the texture
         * it is drawing into, so repeating an effect needs two.
         */
        this.warped = this.addPingPongTarget("warped", {format: "rgba8"});

        /**
         * The warp passes. A full-screen pass draws one material over the whole destination, and binds its `inputs`
         * on that material every frame: `input` below is read in GLSL as `inputMap`. The first pass reads the scene
         * image; later ones read the previous warp's result. `autoSwap: true` swaps the ping-pong pair after the pass,
         * so the next pass reads what this one wrote.
         */
        for (let i = 0; i < MAX_WARP_PASSES; i++) {
            const material = this.createWarpMaterial();
            this.warpPasses.push(this.addRenderPass(new AFullScreenPass({
                name: `warp${i + 1}`,
                material: material,
                renderTarget: this.warped,
                inputs: {input: i === 0 ? this.sceneTarget : this.warped},
                autoSwap: true,
            })) as AFullScreenPass);
        }

        /**
         * The display pass draws to the canvas (no `renderTarget`). Its input is a function, evaluated every frame:
         * the last warp result if any warp pass ran, otherwise the scene image.
         */
        const displayMaterial = AssetManager.CreateShaderMaterial(DISPLAY_SHADER);
        displayMaterial.attachUniformToAppState("grayscale", PostProcessingControls.Grayscale);
        this.displayPass = this.addRenderPass(new AFullScreenPass({
            name: "display",
            material: displayMaterial,
            inputs: {input: () => (this.warpPasses[0].visible ? this.warped : this.sceneTarget)},
        })) as AFullScreenPass;

        /**
         * Finally, point the main pass at the scene target instead of the canvas. (Doing this last means the canvas
         * keeps showing the scene while the shaders load.) The main pass is still the "main" one: the Debug mode's
         * camera controls and picking use its camera.
         */
        this.mainRenderPass.renderTarget = this.sceneTarget;

        // Show as many warp passes as the slider says. An invisible pass doesn't draw (or swap).
        const showWarpPasses = (n: number) => this.warpPasses.forEach((pass, i) => pass.visible = i < n);
        showWarpPasses(GetAppState().getState(PostProcessingControls.WarpPasses));
        this.subscribeToAppState(PostProcessingControls.WarpPasses, showWarpPasses);

        /** The render-target debug view: try "scene", "warped.a" and "warped.b" under Show Target. */
        this.enableRenderTargetDebugView();
    }

    /** A warp material whose uniforms follow the WarpAmount and WarpWaves sliders. */
    createWarpMaterial(): AShaderMaterial {
        const material = AssetManager.CreateShaderMaterial(WARP_SHADER);
        material.attachUniformToAppState("warpAmount", PostProcessingControls.WarpAmount);
        material.attachUniformToAppState("warpWaves", PostProcessingControls.WarpWaves);
        return material;
    }
}
