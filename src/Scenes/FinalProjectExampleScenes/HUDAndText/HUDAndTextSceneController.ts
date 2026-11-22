import {AGLSceneView, AInteractionEvent, ALabel, ATriangleMeshView, APixelOverlay} from "../../../anigraph";
import {ARenderPass} from "../../../anigraph/scene/ARenderPass";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {ADebugInteractionMode} from "../../../anigraph/starter";
import {ExampleBotView, ExampleCirclingBotModel, ExampleTerrainModel, ExampleTerrainView} from "../common";
import {HUD_GRAPH, HUDAndTextSceneModel} from "./HUDAndTextSceneModel";
import {BotLabelModel, HUDTextModel} from "./nodes";

/** The Debug camera controls, plus: each click on the canvas adds one to the HUD's click counter. */
@ALabel("fpexamples.hudandtext.ClickCountMode")
export class ClickCountMode extends ADebugInteractionMode {
    get owner(): HUDAndTextSceneController {
        return this._owner as HUDAndTextSceneController;
    }

    onClick(event: AInteractionEvent): void {
        this.owner.model.countClick();
    }
}

/**
 * # HUDAndText: the scene controller
 *
 * Shows two model graphs: the main graph (through the main pass, which every scene gets) and the HUD graph, drawn by
 * a second pass on top of the first.
 */
export class HUDAndTextSceneController extends ASceneController3D {
    /** The HUD graph's scene view: the view objects for the HUD's nodes. */
    hudSceneView!: AGLSceneView;

    get model(): HUDAndTextSceneModel {
        return this._model as HUDAndTextSceneModel;
    }

    /**
     * Says which of the model's graphs this controller shows. The main graph is registered by `super`; a graph that
     * isn't registered isn't drawn in this window at all.
     */
    registerModelGraphs(): void {
        super.registerModelGraphs();
        this.hudSceneView = this.registerModelGraph(HUD_GRAPH) as AGLSceneView;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExampleCirclingBotModel, ExampleBotView);
        // HUD text boxes are meshes with a material, so the engine's mesh view draws them.
        this.addModelViewSpec(HUDTextModel, ATriangleMeshView);
        // So are the bots' name signs.
        this.addModelViewSpec(BotLabelModel, ATriangleMeshView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    /**
     * After `super.initRendering()` has made the main pass, add the HUD pass after it. `APixelOverlay.PassParams`
     * sets it up to draw *over* the main pass: it doesn't clear the color (so the scene stays), clears depth (so the
     * HUD is never hidden behind scene objects), and isn't interactive (so clicks and picking go to the main pass).
     */
    async initRendering(): Promise<void> {
        await super.initRendering();
        this.addRenderPass(new ARenderPass(APixelOverlay.PassParams("hud", this.hudSceneView, this.model.hudCamera)));
    }

    initInteractions(): void {
        super.initInteractions();
        this.defineInteractionMode("Click to count", new ClickCountMode(this));
        this.setCurrentInteractionMode("Click to count");
    }
}
