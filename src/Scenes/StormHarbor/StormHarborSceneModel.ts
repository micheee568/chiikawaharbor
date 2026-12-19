import {ACameraModel3D, AppState, APointLightModel3D, AShaderMaterial, AssetManager, Color, GetAppState, NodeTransform3D, Quaternion, V3} from "../../anigraph";
import {ASceneModel3D} from "../../anigraph/starter/Scene3D/ASceneModel3D";
import {CAMERA_FAR, WATER_LEVEL, CAMERA_NEAR, HARBOR_HALF_SIZE, SharedControls, WaterControls, WeatherControls, Palette, CHIIKAWA_SCALE} from "./StormHarborConstants";
import {HarborObjectShaderModel} from "./objects/HarborObjectShaderModel";
import {PropModel} from "./objects/PropModel";
import {CharacterModel} from "./characters/CharacterModel";
import {Chiikawa} from "./characters/CharacterSpecs";
import {WaveSet} from "./waves/WaveSet";
import {WaterModel} from "./water/WaterModel";
import {WaterShaderModel} from "./water/WaterShaderModel";
import {reflectedCameraPose} from "./water/Reflection";
import {WaveProbeModel} from "./water/WaveProbeModel";
import {RainModel} from "./weather/RainModel";

export class StormHarborSceneModel extends ASceneModel3D {

    stormLevel: number = 0;

    smoothedStorm: number = 0;

    lastWaterTime?: number;

    //stuff thats partially under the water
    clippedMaterials: AShaderMaterial[] = [];

    moonLight!: APointLightModel3D;

    waves!: WaveSet;

    water!: WaterModel;

    waveProbes: WaveProbeModel[] = [];

    reflectionCamera!: ACameraModel3D;

    rain!: RainModel;

    chiikawa!: CharacterModel;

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
        appState.addColorControl(WaterControls.WaterColor, Color.FromString("#0d2a3a"));
        appState.addSliderIfMissing(WaterControls.ReflectionDistortion, 0.05, 0, 0.2, 0.005);
        appState.addSliderIfMissing(WaterControls.ToonAmount, 1, 0, 1, 0.01);
        appState.addSliderIfMissing(WaterControls.ToonBands, 3, 2, 6, 1);
        appState.addSliderIfMissing(WaterControls.FoamAmount, 0.5, 0, 1, 0.01);
        appState.addCheckboxControl(WaterControls.ShowWaveProbes, false);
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
                HarborObjectShaderModel.Instance.CreateMaterial(undefined, Color.FromString("#5c4330")));
            this.addNode(PropModel.CreateBox(V3(x - half, y - half, -3), V3(x + half, y + half, 5), material));
        }
    }

    initWater() {
        this.waves = WaveSet.Default();
        this.water = WaterModel.CreateWater(HARBOR_HALF_SIZE, 200, WaterShaderModel.Instance.CreateMaterial());
        this.addNode(this.water);
        this.initWaveProbes();
        this.reflectionCamera = ACameraModel3D.CreatePerspectiveFOV(Math.PI / 3, 1, CAMERA_NEAR, CAMERA_FAR);
        this.addNode(this.reflectionCamera);
    }

    //puts second camera under water, mirroring the main camera
    updateReflectionCamera() {
        this.reflectionCamera.camera.setProjection(this.camera.projection.clone());
        this.reflectionCamera.setPose(reflectedCameraPose(this.camera.position, this.camera.forward, this.camera.up));
        WaterShaderModel.Instance.setReflectionPV(this.water.material, this.reflectionCamera.camera.PV);
    }

    //5x5 grid of glowing balls, 4 apart, follow CPU wave height
    initWaveProbes() {
        const yellow = Color.FromString("#ffe000");
        const material = HarborObjectShaderModel.Instance.CreateMaterial(undefined, yellow, yellow);
        for (let i = -2; i <= 2; i++) {
            for (let j = -2; j <= 2; j++) {
                const probe = WaveProbeModel.CreateProbe(material);
                probe.prsa.position = V3(4 * i, 4 * j, WATER_LEVEL);
                probe.visible = false;
                this.waveProbes.push(probe);
                this.addNode(probe);
            }
        }
    }

    //temp chiikawa on block
    initBoat() {
        const crate = this.registerObjectMaterial(
            HarborObjectShaderModel.Instance.CreateMaterial(undefined, Palette.caramel));
        this.addNode(PropModel.CreateBox(V3(-1.8, -11.8, -3), V3(1.8, -8.2, 1.2), crate));
        this.chiikawa = CharacterModel.CreateCharacter(Chiikawa, color =>
            this.registerObjectMaterial(HarborObjectShaderModel.Instance.CreateCharacterMaterial(color)));
        this.chiikawa.prsa.position = V3(0, -10, 1.2);
        this.chiikawa.prsa.scale = CHIIKAWA_SCALE;
        this.chiikawa.prsa.rotation = Quaternion.RotationZ(-Math.PI / 2);
        this.addNode(this.chiikawa);
    }

    initWeather() {
        this.rain = RainModel.Create(AssetManager.getTexture("rainDrop"));
        this.addNode(this.rain);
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
        const dt = Math.min(t - (this.lastWaterTime ?? t), 0.1);
        this.lastWaterTime = t;
        this.smoothedStorm += (this.stormLevel - this.smoothedStorm) * (1 - Math.exp(-dt / 2));
        this.waves.amplitudeScale = 0.6 + 2.4 * this.smoothedStorm;
        this.waves.applyToMaterial(this.water.material);
        WaterShaderModel.Instance.setTime(this.water.material, t);

        //darker water during storm
        const stormColor: Color = GetAppState().getState(WaterControls.WaterColor) ?? Color.FromString("#0d2a3a");
        const calmColor = StormHarborSceneModel.MixColors(Palette.lilac, stormColor, 0.85);
        WaterShaderModel.Instance.setWaterColor(this.water.material,
            StormHarborSceneModel.MixColors(calmColor, stormColor, this.smoothedStorm));
        WaterShaderModel.Instance.setToon(this.water.material,
            GetAppState().getState(WaterControls.ToonAmount) ?? 1,
            GetAppState().getState(WaterControls.ToonBands) ?? 3,
            GetAppState().getState(WaterControls.FoamAmount) ?? 0.5, this.smoothedStorm);
        WaterShaderModel.Instance.setDistortion(this.water.material,
            GetAppState().getState(WaterControls.ReflectionDistortion) ?? 0.05);
        WaterShaderModel.Instance.setLighting(this.water.material, this.camera.position,
            this.moonLight.transform.getPosition());
        this.updateWaveProbes(t);
        this.updateToon();
    }

    static MixColors(a: Color, b: Color, t: number): Color {
        return Color.FromRGBA(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t, 1);
    }

    updateToon() {
        const amount = GetAppState().getState(WaterControls.ToonAmount) ?? 1;
        const bands = GetAppState().getState(WaterControls.ToonBands) ?? 3;
        for (const material of this.clippedMaterials) {
            material.setUniform("toonAmount", amount);
            material.setUniform("toonBands", bands);
        }
    }

    updateWaveProbes(t: number) {
        const show = !!GetAppState().getState(WaterControls.ShowWaveProbes);
        for (const probe of this.waveProbes) {
            probe.visible = show;
            if (show) {
                const p = probe.prsa.position;
                probe.prsa.position = V3(p.x, p.y, this.waves.heightAt(p.x, p.y, t));
            }
        }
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
    }

    updateGameplay(t: number) {
    }
}
