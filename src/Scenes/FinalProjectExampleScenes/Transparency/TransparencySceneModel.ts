import {AMaterial, AppState, AssetManager, Color, GetAppState, NodeTransform3D, V3} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {ExampleBotModel, ExampleCharacterMaterial, ExampleTerrainModel} from "../common";
import {ColorPanelModel} from "./nodes";

/** Names of this scene's control-panel entries. The controller applies most of them (they are renderer settings). */
export const TransparencyControls = {
    Alpha: "Alpha",
    BlendMode: "BlendMode",
    DepthWrite: "DepthWrite",
    DepthTest: "DepthTest",
    SortObjects: "SortObjects",
    RenderOrder: "RenderOrder",
};

/** Choices for the BlendMode control. */
export const BLEND_MODES = ["Normal", "Additive", "Subtractive", "Multiply"];
/** Choices for the RenderOrder control. */
export const RENDER_ORDERS = ["All 0", "Red first", "Blue first"];

/**
 * # Transparency: the scene model
 *
 * Three see-through panels (red nearest the camera, then green, then blue), one behind the other and overlapping, in
 * front of a bot. The ground and the bot are opaque (the default; see `initScene`). All three panels share one material, so the material's settings (blending, depth test, depth write)
 * apply to all of them. The panels are added red first, so that is the order they are drawn in unless the renderer
 * sorts them.
 */
export class TransparencySceneModel extends ASceneModel3D {
    /** Red, green, blue: nearest to farthest from the starting camera. */
    panels: ColorPanelModel[] = [];
    /** The material all three panels share. */
    panelMaterial!: AMaterial;

    initAppState(appState: AppState): void {
        const C = TransparencyControls;
        appState.addSliderIfMissing(C.Alpha, 0.5, 0, 1, 0.01);
        appState.setSelectionControl(C.BlendMode, BLEND_MODES[0], BLEND_MODES);
        appState.addCheckboxControl(C.DepthWrite, false);
        appState.addCheckboxControl(C.DepthTest, true);
        appState.addCheckboxControl(C.SortObjects, false);
        appState.setSelectionControl(C.RenderOrder, RENDER_ORDERS[0], RENDER_ORDERS);
        appState.addButton("UseBestSettings", () => this.useBestSettings());
    }

    /**
     * Sets the controls to the best settings for this scene (see the scene's description): normal blending, depth test
     * on, depth write off, sorting on, no render order. Setting a control's value notifies its subscribers, so the
     * controller applies them as if you had changed them by hand.
     */
    useBestSettings() {
        const appState = GetAppState();
        const C = TransparencyControls;
        appState.setControlPanelStateValue(C.BlendMode, BLEND_MODES[0]);
        appState.setControlPanelStateValue(C.DepthTest, true);
        appState.setControlPanelStateValue(C.DepthWrite, false);
        appState.setControlPanelStateValue(C.SortObjects, true);
        appState.setControlPanelStateValue(C.RenderOrder, RENDER_ORDERS[0]);
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        await AssetManager.loadTexture("./images/terrain/soil1.jpeg", "ground");
        await AssetManager.loadTexture("./images/catfaces/catface03.jpeg", "botFace");
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(-1.2, -4, 1.8), V3(0, 1, 1.1), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        const ground = ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 12, 12, 1);
        this.addNode(ground);

        // A bot behind the panels.
        const bot = ExampleBotModel.Create(AssetManager.getTexture("botFace"), 1.2);
        bot.placeAt(V3(0.3, 3, 0));
        this.addNode(bot);

        // The ground's and the bot's materials are opaque (`material.transparent` is false, the default for AniGraph's
        // shader materials), so three.js draws them first, before every transparent object. If they were marked
        // transparent, then with SortObjects on they would be sorted together with the panels by their centers, and
        // the ground (whose center is nearer the camera than the green and blue panels') would be drawn after those
        // panels and hidden behind them.

        // The engine's `rgba` shader (loaded by default) draws vertex colors, alpha included. It's one of the built-in
        // see-through shaders, so its materials are transparent: Three.js draws transparent objects after all opaque
        // ones. (For your own see-through shader, set `supportsTransparency = true` on its shader model.)
        this.panelMaterial = AssetManager.CreateShaderMaterial("rgba");
        const colors = [Color.FromString("#ff2020"), Color.FromString("#20dd20"), Color.FromString("#3050ff")];
        colors.forEach((color, i) => {
            const panel = ColorPanelModel.CreatePanel(color, 2, 2, this.panelMaterial);
            // Each panel is a bit farther back (+y), higher and shifted sideways, so they overlap in pairs.
            panel.prsa.position = V3(-0.6 + 0.6 * i, 0.8 * i, 0.2 * i);
            this.panels.push(panel);
            this.addNode(panel);
        });
    }

    /** Sets every panel's opacity. */
    setPanelAlpha(alpha: number) {
        this.panels.forEach(panel => panel.setAlpha(alpha));
    }

    timeUpdate(t: number): void {
        for (const node of this.getNodeModels()) {
            node.timeUpdate(t);
        }
    }
}
