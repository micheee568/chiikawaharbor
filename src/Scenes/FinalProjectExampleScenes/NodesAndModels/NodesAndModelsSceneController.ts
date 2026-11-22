import {AInteractionEvent, ALabel} from "../../../anigraph";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {ADebugInteractionMode} from "../../../anigraph/starter";
import {ALoadedView3D} from "../../../anigraph/scene/nodes/loaded/ALoadedView3D";
import {
    ExampleBotModel,
    ExampleBotView,
    ExampleTerrainModel,
    ExampleTerrainView,
    GroundPointAtCursor,
} from "../common";
import {NodesAndModelsSceneModel} from "./NodesAndModelsSceneModel";
import {ChainBotModel, SpinningLoadedModel} from "./nodes";

/**
 * The Debug camera controls, plus: **click the ground to add a bot there**. Subclassing a mode keeps everything it
 * already does and adds to it. (A drag that orbits the camera doesn't count as a click.)
 */
@ALabel("fpexamples.nodesandmodels.ClickToAddMode")
export class ClickToAddMode extends ADebugInteractionMode {
    get owner(): NodesAndModelsSceneController {
        return this._owner as NodesAndModelsSceneController;
    }

    onClick(event: AInteractionEvent): void {
        // The point on the ground (z = 0) under the cursor, if the cursor is over the ground.
        const p = GroundPointAtCursor(this.camera.PV, event.ndcCursor, 0);
        if (p && this.owner.model.ground.containsPoint(p.xy)) {
            this.owner.model.addBotAt(p);
        }
    }
}

/**
 * # Nodes and models: the scene controller
 *
 * `initModelViewSpecs` is the important part here: it pairs every model class in the scene with the view class
 * that draws it.
 */
export class NodesAndModelsSceneController extends ASceneController3D {
    get model(): NodesAndModelsSceneModel {
        return this._model as NodesAndModelsSceneModel;
    }

    /**
     * Model→view specs. A spec matches the model's exact class, so:
     * - `ChainBotModel` needs its own entry even though it extends `ExampleBotModel`; it reuses `ExampleBotView`.
     * - `SpinningLoadedModel` extends the engine's `ALoadedModel3D`, and uses the engine's `ALoadedView3D`.
     * - Group nodes, cameras and lights have built-in specs.
     * A model added with no spec throws an error that names its class.
     */
    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExampleBotModel, ExampleBotView);
        this.addModelViewSpec(ChainBotModel, ExampleBotView);
        this.addModelViewSpec(SpinningLoadedModel, ALoadedView3D);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    /** Replaces the plain Debug mode with one that also adds bots on click, and makes it current. */
    initInteractions(): void {
        super.initInteractions();
        this.defineInteractionMode("Click to add", new ClickToAddMode(this));
        this.setCurrentInteractionMode("Click to add");
    }
}
