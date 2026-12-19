import {AFullScreenPass, AMeshModel3D, ARenderPass, AShaderMaterial, ATriangleMeshView, GetAppState, Quaternion, V3} from "../../anigraph";
import {ASceneController3D} from "../../anigraph/starter/Scene3D";
import {ARenderTarget} from "../../anigraph/rendering/target";
import {StormHarborSceneModel} from "./StormHarborSceneModel";
import {FOG_DEBUG_VIEWS, Palette, SKYBOX_ROTATION, WeatherControls} from "./StormHarborConstants";
import {PropModel} from "./objects/PropModel";
import {CharacterModel} from "./characters/CharacterModel";
import {CharacterPartModel} from "./characters/CharacterPartModel";
import {WaterModel} from "./water/WaterModel";
import {BoatPartModel} from "./boat/BoatPartModel";
import {BoatMode} from "./boat/BoatMode";
import {BoatModel} from "./boat/BoatModel";
import {BuoyancyPointModel} from "./boat/BuoyancyPointModel";

import {RainModel} from "./weather/RainModel";
import {RainView} from "./weather/RainView";
import {SprayModel} from "./weather/SprayModel";
import {SprayView} from "./weather/SprayView";
import {FogMaterial} from "./weather/FogMaterial";
import {WaterShaderModel} from "./water/WaterShaderModel";
import {WaveProbeModel} from "./water/WaveProbeModel";

const STORM_SKYBOX_URLS = ["rt", "lf", "up", "dn", "ft", "bk"].map(
    face => `./images/cube/clouds/graycloud_${face}.jpg`);

export class StormHarborSceneController extends ASceneController3D {
    sceneTarget!: ARenderTarget;
    fogMaterial!: AShaderMaterial;
    fogPass!: AFullScreenPass;

    reflectionTarget!: ARenderTarget;

    reflectionPass!: ARenderPass;

    get model(): StormHarborSceneModel {
        return this._model as StormHarborSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(BoatPartModel, ATriangleMeshView);
        this.addModelViewSpec(PropModel, ATriangleMeshView);
        this.addModelViewSpec(CharacterModel, ATriangleMeshView);
        this.addModelViewSpec(CharacterPartModel, ATriangleMeshView);
        this.addModelViewSpec(WaterModel, ATriangleMeshView);
        this.addModelViewSpec(WaveProbeModel, ATriangleMeshView);
        this.addModelViewSpec(BoatModel, ATriangleMeshView);
        this.addModelViewSpec(RainModel, RainView);
        this.addModelViewSpec(BuoyancyPointModel, ATriangleMeshView);
        this.addModelViewSpec(SprayModel, SprayView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap(STORM_SKYBOX_URLS, SKYBOX_ROTATION);
    }


    async initRendering(): Promise<void> {
        await super.initRendering();
        await this.initReflectionPass();
        await this.initPostProcessing();
        await this.initHUDPass();
        this.enableRenderTargetDebugView();
    }

    //draws scene from mirrored camera
    async initReflectionPass(): Promise<void> {
        this.reflectionTarget = this.addRenderTarget("reflection", {scale: 0.5, format: "rgba8"});
        WaterShaderModel.Instance.setReflectionTexture(this.model.water.material, this.reflectionTarget.targetTexture);
        this.reflectionPass = this.addRenderPass(new ARenderPass({
            name: "reflection",
            sceneView: this.mainSceneView,
            cameraModel: this.model.reflectionCamera,
            renderTarget: this.reflectionTarget,
            hide: [this.model.water, ...this.model.waveProbes],
            beforeRender: () => {
                this.model.updateReflectionCamera();
                this.model.setClipBelowWater(true);
            },
            afterRender: () => this.model.setClipBelowWater(false),
        }), 0);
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
        this.fogMaterial.setUniform("outlineColor", V3(Palette.ink.r, Palette.ink.g, Palette.ink.b));
        this.fogMaterial.setUniform("outlineWidth", fog.outlineWidth);
        this.fogMaterial.setUniform("outlineStrength", fog.outlineStrength);
        this.fogMaterial.setUniform("flash", fog.flash);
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
