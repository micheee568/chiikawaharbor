import {AMeshModel3D, ATriangleMeshView, Quaternion} from "../../anigraph";
import {ASceneController3D} from "../../anigraph/starter/Scene3D/ASceneController3D";
import {StormHarborSceneModel} from "./StormHarborSceneModel";
import {PropModel} from "./objects/PropModel";
import {WaterModel} from "./water/WaterModel";
import {BoatPartModel} from "./boat/BoatPartModel";
import {BoatMode} from "./boat/BoatMode";
import {BoatModel} from "./boat/BoatModel";
import {BuoyancyPointModel} from "./boat/BuoyancyPointModel";

import {RainModel} from "./weather/RainModel";
import {RainView} from "./weather/RainView";

const STORM_SKYBOX_URLS = ["rt", "lf", "up", "dn", "ft", "bk"].map(
    face => `./images/cube/clouds/graycloud_${face}.jpg`);

export class StormHarborSceneController extends ASceneController3D {

    get model(): StormHarborSceneModel {
        return this._model as StormHarborSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(BoatPartModel, ATriangleMeshView);
        this.addModelViewSpec(PropModel, ATriangleMeshView);
        this.addModelViewSpec(WaterModel, ATriangleMeshView);
        this.addModelViewSpec(BoatModel, ATriangleMeshView);
        this.addModelViewSpec(RainModel, RainView);
        this.addModelViewSpec(BuoyancyPointModel, ATriangleMeshView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap(STORM_SKYBOX_URLS, Quaternion.RotationX(Math.PI / 2));
    }


    async initRendering(): Promise<void> {
        await super.initRendering();
        await this.initReflectionPass();
        await this.initPostProcessing();
        await this.initHUDPass();
        this.enableRenderTargetDebugView();
    }

    async initReflectionPass(): Promise<void> {
    }

    async initPostProcessing(): Promise<void> {
    }

    async initHUDPass(): Promise<void> {
    }

    initInteractions(): void {
        super.initInteractions();
        this.initBoatInteraction();
    }

    initBoatInteraction() {
        this.defineInteractionMode(BoatMode.MODE_NAME, new BoatMode(this));
        this.setCurrentInteractionMode(BoatMode.MODE_NAME);
    }
}
