import {AppState, APointLightModel3D, AShaderMaterial, AssetManager, Color, GetAppState, NodeTransform3D, V3} from "../../anigraph";
import {ASceneModel3D} from "../../anigraph/starter/Scene3D/ASceneModel3D";
import {CAMERA_FAR, CAMERA_NEAR, HARBOR_HALF_SIZE, SharedControls, WeatherControls} from "./StormHarborConstants";
import {HarborObjectShaderModel} from "./objects/HarborObjectShaderModel";
import {PropModel} from "./objects/PropModel";
import {WaveSet} from "./waves/WaveSet";
import {WaterModel} from "./water/WaterModel";
import {RainModel} from "./weather/RainModel";
import {SprayModel} from "./weather/SprayModel";

export class StormHarborSceneModel extends ASceneModel3D {

    stormLevel: number = 0;

    //stuff thats partially under the water
    clippedMaterials: AShaderMaterial[] = [];

    moonLight!: APointLightModel3D;

    waves!: WaveSet;

    water!: WaterModel;

    rain!: RainModel;

    spray!: SprayModel;

    lastWeatherTime?: number;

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
        appState.addSliderIfMissing(WeatherControls.RainAmount, 1, 0, 1, 0.01);
    }

    initGameplayControls(appState: AppState) {
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await HarborObjectShaderModel.Load();
        await RainModel.LoadShaderModel();
        await SprayModel.LoadShaderModel();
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
        this.waves = new WaveSet();
        const material = HarborObjectShaderModel.Instance.CreateMaterial(undefined, Color.FromString("#1b3a5c"));
        this.water = WaterModel.CreateWater(HARBOR_HALF_SIZE, 200, material);
        this.addNode(this.water);
    }

    initBoat() {
    }

    initWeather() {
        this.rain = RainModel.Create(AssetManager.getTexture("rainDrop"));
        this.addNode(this.rain);
        this.spray = SprayModel.Create(AssetManager.getTexture("rainDrop"));
        this.addNode(this.spray);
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
    }

    updateBoat(t: number) {
    }

    updateWeather(t: number) {
        // clamped so a paused tab does not make drops jump through the water in one step
        const dt = Math.min(t - (this.lastWeatherTime ?? t), 0.1);
        this.lastWeatherTime = t;
        this.rain.rainAmount = GetAppState().getState(WeatherControls.RainAmount) ?? 1;
        this.rain.cameraPosition = this.camera.position;
        this.rain.step(dt, this.waves, t, this.stormLevel);
        this.rain.timeUpdate(t);
        this.spray.cameraRight = this.camera.right;
        this.spray.cameraUp = this.camera.up;
        this.spray.step(dt);
        this.spray.timeUpdate(t);
    }

    updateGameplay(t: number) {
    }
}
