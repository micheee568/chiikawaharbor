import {AppState, APointLightModel3D, AShaderMaterial, AssetManager, Color, GetAppState, NodeTransform3D, V3} from "../../anigraph";
import {ASceneModel3D} from "../../anigraph/starter/Scene3D/ASceneModel3D";
import {CAMERA_FAR, CAMERA_NEAR, HARBOR_HALF_SIZE, SharedControls} from "./StormHarborConstants";
import {HarborObjectShaderModel} from "./objects/HarborObjectShaderModel";
import {PropModel} from "./objects/PropModel";
import {WaveSet} from "./waves/WaveSet";
import {WaterModel} from "./water/WaterModel";
import {WaterShaderModel} from "./water/WaterShaderModel";
import {RainModel} from "./weather/RainModel";

export class StormHarborSceneModel extends ASceneModel3D {

    stormLevel: number = 0;

    //stuff thats partially under the water
    clippedMaterials: AShaderMaterial[] = [];

    moonLight!: APointLightModel3D;

    waves!: WaveSet;

    water!: WaterModel;

    rain!: RainModel;

    registerObjectMaterial(material: AShaderMaterial): AShaderMaterial {
        this.clippedMaterials.push(material);
        return material;
    }

    setClipBelowWater(on: boolean) {
        for (const material of this.clippedMaterials) {
            material.setUniform("clipBelowWater", on);
        }
    }

    initAppState(appState: AppState): void {
        appState.addSliderIfMissing(SharedControls.StormLevel, 0, 0, 1, 0.01);
        this.initWaterControls(appState);
        this.initBoatControls(appState);
        this.initWeatherControls(appState);
        this.initGameplayControls(appState);
    }

    initWaterControls(appState: AppState) {
    }

    initBoatControls(appState: AppState) {
    }

    initWeatherControls(appState: AppState) {
    }

    initGameplayControls(appState: AppState) {
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await HarborObjectShaderModel.Load();
        await WaterShaderModel.Load();
        await RainModel.LoadShaderModel();
        await AssetManager.loadTexture("./images/gradientParticle.png", "rainDrop");
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0, CAMERA_NEAR, CAMERA_FAR);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -20, 6), V3(0, 0, 1), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        this.moonLight = this.addPointLight(new NodeTransform3D(V3(-30, 40, 60)), Color.FromString("#b8c8ff"), 1, 0, 0);
        this.initPlaceholderProps();
        this.initWater();
        this.initBoat();
        this.initWeather();
        this.initGameplay();
    }

    //4 pillars in harbor lol
    initPlaceholderProps() {
        const half = 0.4;
        for (const [x, y] of [[-8, 10], [8, 10], [-8, 20], [8, 20]]) {
            const material = this.registerObjectMaterial(
                HarborObjectShaderModel.Instance.CreateMaterial(undefined, Color.FromString("#8a6f50")));
            this.addNode(PropModel.CreateBox(V3(x - half, y - half, -3), V3(x + half, y + half, 5), material));
        }
    }

    initWater() {
        this.waves = WaveSet.Default();
        this.water = WaterModel.CreateWater(HARBOR_HALF_SIZE, 200, WaterShaderModel.Instance.CreateMaterial());
        this.addNode(this.water);
    }

    initBoat() {
    }

    initWeather() {
        this.rain = RainModel.Create(AssetManager.getTexture("rainDrop"));
        this.addNode(this.rain);
        for (let i = 0; i < 200; i++) {
            const p = this.rain.particles[i];
            p.position = V3(-3 + 6 * Math.random(), -3 + 6 * Math.random(), 1 + 4 * Math.random());
            p.size = 0.15;
            p.color = Color.FromRGBA(0.8, 0.85, 0.95, 0.8);
            p.visible = true;
        }
    }

    initGameplay() {
    }

    timeUpdate(t: number): void {
        this.stormLevel = GetAppState().getState(SharedControls.StormLevel) ?? 0;
        this.updateWater(t);
        this.updateBoat(t);
        this.updateWeather(t);
        this.updateGameplay(t);
    }

    updateWater(t: number) {
        this.waves.amplitudeScale = 1 + 2 * this.stormLevel;
        this.waves.applyToMaterial(this.water.material);
        WaterShaderModel.Instance.setTime(this.water.material, t);
    }

    updateBoat(t: number) {
    }

    updateWeather(t: number) {
        this.rain.timeUpdate(t);
    }

    updateGameplay(t: number) {
    }
}
