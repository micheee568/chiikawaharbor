import {
    ACameraModel3D,
    APixelOverlay,
    AppState,
    ARenderContext,
    AssetManager,
    GetAppState,
    NodeTransform3D,
    V3,
} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {ExampleCharacterMaterial, ExampleCirclingBotModel, ExampleTerrainModel} from "../common";
import {BotLabelModel, HUDTextModel} from "./nodes";

/** Names of this scene's control-panel entries. */
const Controls = {
    ShowLabels: "ShowLabels",
    ShowCrosshair: "ShowCrosshair",
};

/** The HUD's model graph, and the key its camera is registered under. */
export const HUD_GRAPH = "HUD";
const HUD_CAMERA = "HUD_CAMERA";
/** Distance from the canvas edges to the corner readouts, in pixels. */
const MARGIN = 12;

/**
 * # HUDAndText: the scene model
 *
 * Two model graphs:
 * - the **main graph**: a ground and three bots walking around circles, each with a name sign as a child (so the sign
 *   moves and turns with its bot), seen through the main camera;
 * - the **HUD graph**: text drawn over the picture through a **pixel-overlay camera**, an orthographic camera in
 *   which one world unit is one CSS pixel, with the origin at the canvas's bottom-left corner. Things in it keep their
 *   size on screen however the main camera moves. It holds a timer (top left), a click counter (top right), a
 *   crosshair (center).
 *
 * Every frame, {@link timeUpdate} steps the bots and updates the readouts.
 */
export class HUDAndTextSceneModel extends ASceneModel3D {
    bots: ExampleCirclingBotModel[] = [];
    /** The overlay camera (one unit = one CSS pixel). */
    hudCamera!: ACameraModel3D;
    timerText!: HUDTextModel;
    clickText!: HUDTextModel;
    crosshair!: HUDTextModel;
    /** One name sign per bot, each a child of its bot. */
    labels: BotLabelModel[] = [];
    /** How many times the canvas was clicked. */
    clickCount: number = 0;
    /** The canvas size in CSS pixels, from the last resize. */
    canvasWidth: number = 1;
    canvasHeight: number = 1;

    initAppState(appState: AppState): void {
        appState.addCheckboxControl(Controls.ShowLabels, true);
        appState.addCheckboxControl(Controls.ShowCrosshair, true);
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
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -12, 6), V3(0, 0, 0.5), V3(0, 0, 1)));
        // Creates the HUD graph, an overlay camera in it, and registers the camera. Its size is set on resize.
        this.hudCamera = APixelOverlay.AddToSceneModel(this, HUD_GRAPH, HUD_CAMERA);
    }

    initScene(): void {
        this.addViewLight();
        this.addNode(ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 16, 16, 1));
        this.bots = [
            ExampleCirclingBotModel.CreateCircling(AssetManager.getTexture("botFace"), 1.0, 5, 0.04, 0),
            ExampleCirclingBotModel.CreateCircling(AssetManager.getTexture("otherBotFace"), 0.8, 3, -0.06, Math.PI / 2),
            ExampleCirclingBotModel.CreateCircling(AssetManager.getTexture("otherBotFace"), 0.6, 6.5, 0.03, Math.PI),
        ];
        this.bots.forEach(bot => this.addNode(bot));

        // The HUD. Its nodes go in the HUD graph, not the main graph (`addNode` adds to the main graph).
        const hud = this.getModelGraph(HUD_GRAPH)!;
        // Readouts: white text on a dark, see-through box.
        const readoutStyle = {fontSize: 20, color: "#ffffff", background: "rgba(0, 0, 0, 0.5)", padding: 8, baseline: "middle" as const};
        this.timerText = HUDTextModel.CreateText("Time: 0.0 s", 180, 36, {...readoutStyle, align: "left"});
        this.clickText = HUDTextModel.CreateText("Clicks: 0", 180, 36, {...readoutStyle, align: "right"});
        // The crosshair is a "+" in a box centered on its position.
        this.crosshair = HUDTextModel.CreateText("+", 40, 40, {fontSize: 36, color: "#ffee66", align: "center", baseline: "middle"}, "center");
        for (const node of [this.timerText, this.clickText, this.crosshair]) {
            hud.addChild(node);
        }
        // One name sign per bot, in the scene (not the HUD): a child of the bot, standing a little above its head.
        // As a child, it moves and turns with the bot; nothing has to update it.
        this.bots.forEach((bot, i) => {
            const label = BotLabelModel.CreateLabel(`Bot ${i + 1}`, 1.2, bot.size + 0.15,
                {fontSize: 40, color: "#ffffff", background: "rgba(20, 40, 90, 0.7)", align: "center", baseline: "middle"});
            this.labels.push(label);
            bot.addChild(label);
        });
        const showLabels = (v: boolean) => this.labels.forEach(label => label.visible = v);
        this.subscribeToAppState(Controls.ShowLabels, showLabels);
        showLabels(GetAppState().getState(Controls.ShowLabels));

        this.subscribeToAppState(Controls.ShowCrosshair, (v: boolean) => this.crosshair.visible = v);
        this.crosshair.visible = GetAppState().getState(Controls.ShowCrosshair);
        this.layoutHUD();
    }

    /**
     * Called when the canvas changes size. The main camera's aspect ratio is updated by `super`; we also refit the
     * overlay camera to the new size in pixels, and move the readouts to the new corners.
     */
    onContextResize(context: ARenderContext, controller?: any): void {
        super.onContextResize(context, controller);
        const shape = context.getShape();
        this.canvasWidth = shape.x;
        this.canvasHeight = shape.y;
        if (this.hudCamera) {
            APixelOverlay.FitCamera(this.hudCamera, shape.x, shape.y);
        }
        this.layoutHUD();
    }

    /** Puts the readouts in the top corners and the crosshair in the middle. */
    layoutHUD() {
        if (!this.timerText) {
            return; // not created yet
        }
        const top = this.canvasHeight - MARGIN - 36;
        this.timerText.placeAt(MARGIN, top);
        this.clickText.placeAt(this.canvasWidth - MARGIN - 180, top);
        this.crosshair.placeAt(this.canvasWidth / 2, this.canvasHeight / 2);
    }

    /** Counts a click (the controller's interaction mode calls this). */
    countClick() {
        this.clickCount += 1;
    }

    /**
     * Each frame: step the bots (their signs move with them, as children) and update the readouts.
     */
    timeUpdate(t: number): void {
        for (const bot of this.bots) {
            bot.timeUpdate(t);
        }
        // Rounded to a tenth of a second, so the text (and its texture) changes at most ten times a second.
        this.timerText.setText(`Time: ${t.toFixed(1)} s`);
        this.clickText.setText(`Clicks: ${this.clickCount}`);
    }
}
