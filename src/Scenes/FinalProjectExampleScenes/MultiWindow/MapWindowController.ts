import {AGLSceneView, Color} from "../../../anigraph";
import {ARenderPass} from "../../../anigraph/scene/ARenderPass";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {
    ExampleBotModel,
    ExampleBotView,
    ExamplePlayerModel,
    ExamplePlayerView,
    ExampleTerrainModel,
    ExampleTerrainView,
} from "../common";
import {MultiWindowSceneModel} from "./MultiWindowSceneModel";

/**
 * # MultiWindow: the map window's controller
 *
 * A second controller for the same scene model. It differs from the main window's in three ways:
 * - **its camera**: `getCameraKey()` names the map camera, so this window draws through it (and resizing this window
 *   resizes only that camera);
 * - **its graphs**: it also registers the map-only graph, and adds a render pass that draws it, so the marker is
 *   drawn here;
 * - **its interaction modes**: none of its own. Interaction modes are shared by name across windows, so a window that
 *   doesn't define the current mode uses its default mode, which does nothing. The map camera doesn't move; only the marker does.
 *
 * Every model class in the graphs it shows needs a view spec *in this controller too*.
 */
export class MapWindowController extends ASceneController3D {
    /** The views of the map-only graph's nodes. */
    mapOnlySceneView!: AGLSceneView;

    get model(): MultiWindowSceneModel {
        return this._model as MultiWindowSceneModel;
    }

    /** This window draws through the camera registered under this key. */
    getCameraKey(): string {
        return MultiWindowSceneModel.MAP_CAMERA_KEY;
    }

    /** The main graph (`super`), plus the map-only graph. Each registered graph gets its own scene view. */
    registerModelGraphs(): void {
        super.registerModelGraphs();
        this.mapOnlySceneView = this.registerModelGraph(MultiWindowSceneModel.MAP_ONLY_GRAPH) as AGLSceneView;
    }

    /**
     * The automatic main pass draws only the main graph's scene view, so the map-only graph needs a pass of its own.
     * It draws after the main pass, through the same camera, without clearing the picture or the depth buffer, so the
     * marker is drawn into the same image (and hidden by anything in front of it).
     */
    async initRendering(): Promise<void> {
        await super.initRendering();
        this.addRenderPass(new ARenderPass({
            name: "mapOnly",
            sceneView: this.mapOnlySceneView,
            cameraModel: this.cameraModel,
            clearColor: false,
            clearDepth: false,
        }));
    }

    initModelViewSpecs(): void {
        // `super` registers the built-in views, including the mesh view the marker uses.
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExamplePlayerModel, ExamplePlayerView);
        this.addModelViewSpec(ExampleBotModel, ExampleBotView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        // A plain dark background instead of the sky (looking straight down, you'd only see the edge of the terrain).
        this.setClearColor(Color.FromString("#202830"));
    }

    /** No interaction modes of its own (see the class comment). */
    initInteractions(): void {
    }
}
