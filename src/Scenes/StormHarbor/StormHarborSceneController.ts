import {ARenderPass, ATriangleMeshView} from "../../anigraph";
import {ARenderTarget} from "../../anigraph/rendering/target/ARenderTarget";
import {SKYBOX_ROTATION} from "./StormHarborConstants";
import {ASceneController3D} from "../../anigraph/starter/Scene3D/ASceneController3D";
import {StormHarborSceneModel} from "./StormHarborSceneModel";
import {PropModel} from "./objects/PropModel";
import {CharacterModel} from "./characters/CharacterModel";
import {CharacterPartModel} from "./characters/CharacterPartModel";
import {WaterModel} from "./water/WaterModel";
import {WaterShaderModel} from "./water/WaterShaderModel";
import {WaveProbeModel} from "./water/WaveProbeModel";
import {RainModel} from "./weather/RainModel";
import {RainView} from "./weather/RainView";

const STORM_SKYBOX_URLS = ["rt", "lf", "up", "dn", "ft", "bk"].map(
    face => `./images/cube/clouds/graycloud_${face}.jpg`);

export class StormHarborSceneController extends ASceneController3D {

    reflectionTarget!: ARenderTarget;

    reflectionPass!: ARenderPass;

    get model(): StormHarborSceneModel {
        return this._model as StormHarborSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(PropModel, ATriangleMeshView);
        this.addModelViewSpec(CharacterModel, ATriangleMeshView);
        this.addModelViewSpec(CharacterPartModel, ATriangleMeshView);
        this.addModelViewSpec(WaterModel, ATriangleMeshView);
        this.addModelViewSpec(WaveProbeModel, ATriangleMeshView);
        this.addModelViewSpec(RainModel, RainView);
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
    }

    async initHUDPass(): Promise<void> {
    }

    initInteractions(): void {
        super.initInteractions();
        this.initBoatInteraction();
    }

    initBoatInteraction() {
    }
}
