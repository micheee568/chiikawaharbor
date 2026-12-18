import {AShaderMaterial, ATriangleMeshView, Quaternion} from "../../anigraph";
import {ASceneController3D} from "../../anigraph/starter/Scene3D/ASceneController3D";
import {AFullScreenPass} from "../../anigraph/scene/AFullScreenPass";
import {ARenderTarget} from "../../anigraph/rendering/target/ARenderTarget";
import {StormHarborSceneModel} from "./StormHarborSceneModel";
import {PropModel} from "./objects/PropModel";
import {WaterModel} from "./water/WaterModel";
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
        this.addModelViewSpec(PropModel, ATriangleMeshView);
        this.addModelViewSpec(WaterModel, ATriangleMeshView);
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
        })) as AFullScreenPass;
        //last so the canvas keeps showing the scene while the fog shader loads
        this.mainRenderPass.renderTarget = this.sceneTarget;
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
