import {AFullScreenPass, AMeshModel3D, AShaderMaterial, ATriangleMeshView, GetAppState, Quaternion} from "../../anigraph";
import {ASceneController3D} from "../../anigraph/starter/Scene3D";
import {ARenderTarget} from "../../anigraph/rendering/target";
import {StormHarborSceneModel} from "./StormHarborSceneModel";
import {FOG_DEBUG_VIEWS, WeatherControls} from "./StormHarborConstants";
import {PropModel} from "./objects/PropModel";
import {WaterModel} from "./water/WaterModel";
import {BoatPartModel} from "./boat/BoatPartModel";
import {BoatMode} from "./boat/BoatMode";
import {BoatModel} from "./boat/BoatModel";

import {RainModel} from "./weather/RainModel";
import {RainView} from "./weather/RainView";
import {SprayModel} from "./weather/SprayModel";
import {SprayView} from "./weather/SprayView";
import {FogMaterial} from "./weather/FogMaterial";

const STORM_SKYBOX_URLS = ["rt", "lf", "up", "dn", "ft", "bk"].map(
    face => `./images/cube/clouds/graycloud_${face}.jpg`);

export class StormHarborSceneController extends ASceneController3D {
    sceneTarget!: ARenderTarget;
    fogMaterial!: AShaderMaterial;
    fogPass!: AFullScreenPass;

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
        this.addModelViewSpec(SprayModel, SprayView);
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
        await FogMaterial.Load();
        this.sceneTarget = this.addRenderTarget("scene", {depth: true, format: "rgba8"});
        this.fogMaterial = FogMaterial.Create();
        this.fogPass = this.addRenderPass(new AFullScreenPass({
            name: "fog",
            material: this.fogMaterial,
            inputs: {input: this.sceneTarget, inputDepth: this.sceneTarget.depthTexture},
            beforeRender: () => this.updateFogUniforms(),
        })) as AFullScreenPass;
        //last so the canvas keeps showing the scene while the fog shader loads
        this.mainRenderPass.renderTarget = this.sceneTarget;
    }

    updateFogUniforms() {
        FogMaterial.setCameraUniforms(this.fogMaterial, this.model.camera);
        const view = FOG_DEBUG_VIEWS.indexOf(GetAppState().getState(WeatherControls.FogDebugView));
        this.fogMaterial.setUniform("fogDebugView", Math.max(view, 0), "int");
        const fog = this.model.fogSettings;
        this.fogMaterial.setUniform("fogColor", fog.color);
        this.fogMaterial.setUniform("fogDensity", fog.density);
        this.fogMaterial.setUniform("fogHeightFalloff", fog.heightFalloff);
        this.fogMaterial.setUniform("waterLevel", fog.waterLevel);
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
