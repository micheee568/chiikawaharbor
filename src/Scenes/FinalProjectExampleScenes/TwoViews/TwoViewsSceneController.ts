import {AGLNodeView, AGLSceneView, GetAppState} from "../../../anigraph";
import {ARenderPass} from "../../../anigraph/scene/ARenderPass";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {
    ExampleBotView,
    ExampleCirclingBotModel,
    ExampleOrbitParticlesModel,
    ExampleOrbitParticlesView,
    ExampleTerrainModel,
    ExampleTerrainView,
} from "../common";
import {MapTileView} from "./nodes";
import {TwoViewsControls, TwoViewsSceneModel} from "./TwoViewsSceneModel";

/** The map's scene view and render pass are both called this. */
const MAP = "map";

/**
 * # TwoViews: the scene controller
 *
 * Draws one scene twice, side by side:
 * - the **"main" pass** (left half of the canvas): the main scene view through the main camera;
 * - the **"map" pass** (right half): a second **scene view** of the same model graph, through the overhead camera.
 *
 * A **scene view** is a set of view objects, one per node, made from that scene view's own model→view specs. Both
 * scene views here watch the same model graph, so when a bot moves, both pictures change; but the map's scene view
 * draws bots with a different view class (flat tiles instead of boxes).
 *
 * The map pass also has a **view filter**: a function that can leave views out of that one pass (here, the ring of
 * spheres, unless **ShowSpheresOnMap** is on).
 */
export class TwoViewsSceneController extends ASceneController3D {
    mapSceneView!: AGLSceneView;
    mainPass!: ARenderPass;
    mapPass!: ARenderPass;

    get model(): TwoViewsSceneModel {
        return this._model as TwoViewsSceneModel;
    }

    /**
     * Registers the views, creates the map's scene view, and adds both render passes.
     *
     * Order matters: `addModelViewSpec` (with no scene-view name) registers a spec with every scene view that
     * **exists at that moment**. So we register the main view's specs first, *then* create the map's scene view, and
     * give it its own specs by name.
     */
    initModelViewSpecs(): void {
        // The main scene view (it already exists): the built-in defaults, then this scene's classes.
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExampleCirclingBotModel, ExampleBotView);
        this.addModelViewSpec(ExampleOrbitParticlesModel, ExampleOrbitParticlesView);

        // The map's scene view: a second set of views for the same model graph. Same terrain and spheres, but bots
        // are drawn as flat tiles. (Cameras, lights and groups get default views in every scene view.)
        this.mapSceneView = this.createSceneView(MAP, this.model.modelGraph);
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView, undefined, MAP);
        this.addModelViewSpec(ExampleCirclingBotModel, MapTileView, undefined, MAP);
        this.addModelViewSpec(ExampleOrbitParticlesModel, ExampleOrbitParticlesView, undefined, MAP);

        /**
         * The passes. A `viewport` is `[x, y, width, height]` as fractions of the canvas, from its bottom-left corner:
         * the main pass gets the left half, the map pass the right half. Each pass clears only its own viewport.
         *
         * Because we add passes here, before `initRendering()`, the scene doesn't get its automatic main pass. So we
         * say which pass is the main one (`setMainRenderPass`): its camera is the one the Debug mode moves, and the
         * one used for picking.
         */
        this.mainPass = this.addRenderPass(new ARenderPass({
            name: "main",
            sceneView: this.mainSceneView,
            cameraModel: this.model.cameraModel,
            viewport: [0, 0, 0.5, 1],
        }));
        this.setMainRenderPass(this.mainPass);

        /**
         * The map pass draws the map's scene view through the overhead camera. Its `viewFilter` is called for each
         * view in that scene view, every frame: returning `false` leaves the view (and its children) out of this
         * pass only. The models are untouched, so the main pass still draws the spheres.
         */
        this.mapPass = this.addRenderPass(new ARenderPass({
            name: MAP,
            sceneView: this.mapSceneView,
            cameraModel: this.model.mapCamera,
            viewport: [0.5, 0, 0.5, 1],
            viewFilter: (view: AGLNodeView) => this.showOnMap(view),
        }));
    }

    /** The map pass's view filter: false (leave out) for the ring of spheres, unless ShowSpheresOnMap is on. */
    showOnMap(view: AGLNodeView): boolean {
        if (view.model === this.model.spheres) {
            return GetAppState().getState(TwoViewsControls.ShowSpheresOnMap);
        }
        return true;
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }
}
