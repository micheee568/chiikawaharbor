import {AppState, APointLightModel3D, AShaderMaterial, AssetManager, Color, GetAppState, NodeTransform3D, V3} from "../../anigraph";
import {ASceneModel3D} from "../../anigraph/starter/Scene3D/ASceneModel3D";
import {HarborObjectShaderModel} from "./objects/HarborObjectShaderModel";
import {PropModel} from "./objects/PropModel";
import {WaveSet} from "./waves/WaveSet";
import {WaterModel} from "./water/WaterModel";
import {BoatModel} from "./boat/BoatModel";
import {CAMERA_FAR, CAMERA_NEAR, HARBOR_HALF_SIZE, SharedControls, BoatCamera, BoatControls, WATER_LEVEL, WeatherControls} from "./StormHarborConstants";
import {RainModel} from "./weather/RainModel";
import {ChaseCamera} from "./boat/ChaseCamera";
import {BuoyancyPointModel} from "./boat/BuoyancyPointModel";

export class StormHarborSceneModel extends ASceneModel3D {

    boat!: BoatModel;
    buoyancyMarkers: BuoyancyPointModel[] = [];

    stormLevel: number = 0;
    // BOATTT
    chaseCameraActive: boolean = false;

    //stuff thats partially under the water
    clippedMaterials: AShaderMaterial[] = [];

    moonLight!: APointLightModel3D;

    waves!: WaveSet;

    water!: WaterModel;

    rain!: RainModel;

    lastWeatherTime?: number;

    chaseCamera!: ChaseCamera;

    cameraLastT?: number;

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
        appState.addSliderIfMissing(BoatControls.Thrust, 6, 0, 20, 0.1);
        appState.addSliderIfMissing(BoatControls.TurnRate, 1.2, 0, 4, 0.05);
        appState.addCheckboxControl(BoatControls.SmoothCamera, true);
        appState.addSliderIfMissing(BoatControls.CameraLag, 0.35, 0.05, 1, 0.01);
        appState.addSliderIfMissing(BoatControls.WindStrength, 1, 0, 5, 0.1);
        appState.addCheckboxControl(BoatControls.ShowBuoyancyPoints, false);
        appState.addCheckboxControl(BoatControls.FloatingOn, true);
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
        const boatMaterial = HarborObjectShaderModel.Instance.CreateMaterial(
            undefined,
            Color.FromString("#8a6f50")
        );

        this.boat = BoatModel.CreateBoat(boatMaterial);
        this.boat.transform.setPosition(V3(0, 0, WATER_LEVEL));
        this.addNode(this.boat);

        for (const partMaterial of this.boat.materials()){ this.registerObjectMaterial(partMaterial); }
        this.chaseCamera = new ChaseCamera();

        const markerMaterial = HarborObjectShaderModel.Instance.CreateMaterial(
            undefined,
            Color.FromString("#ffcc33"),
            Color.FromString("#ffcc33")
        );

        for (let i = 0; i < 4; i++) {
            const marker = BuoyancyPointModel.CreateMarker(markerMaterial);
            marker.visible = false;
            this.buoyancyMarkers.push(marker);
            this.addNode(marker);
        }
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
        this.updateBuoyancyMarkers(t);
        this.updateWeather(t);
        this.updateGameplay(t);
    }

    updateWater(t: number) {
        this.waves.amplitudeScale = 1 + 2 * this.stormLevel;
    }

    updateBoat(t: number) {
        this.boat.update(t, this.waves, this.stormLevel);
        const dt = this.cameraLastT === undefined ? 0 : Math.min(0.05, Math.max(0, t - this.cameraLastT));
        this.cameraLastT = t;
        if (this.chaseCameraActive) {
            this.cameraModel.setTransform(this.chaseCamera.update(this.boat, this.waves, t, dt));
        }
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

    setBoatInput(throttle: number, rudder: number){ this.boat.setInput(throttle, rudder); }

    orbitChaseCamera(dYaw: number, dPitch: number){ this.chaseCamera.addOrbit(dYaw, dPitch); }

    zoomChaseCamera(factor: number){ this.chaseCamera.zoom(factor); }

    toggleCameraMode() {
        const started = this.addTimedAction(
            (p: number) => { this.chaseCamera.blendProgress = p; },
            0.6,
            () => { this.chaseCamera.endTransition(); },
            undefined,
            "cameraBlend"
        );
        // a press during a blend is ignored
        if (started !== undefined){ this.chaseCamera.beginTransition(); }
    }

    updateBuoyancyMarkers(t: number) {
        const showMarkers =
            GetAppState().getState(BoatControls.ShowBuoyancyPoints) ?? false;

        const positions = this.boat.buoyancySampleWorldPositions();

        for (let i = 0; i < this.buoyancyMarkers.length; i++) {
            const marker = this.buoyancyMarkers[i];
            marker.visible = showMarkers;

            if (!showMarkers) continue;

            const point = positions[i];
            const waterHeight = this.waves.heightAt(point.x, point.y, t);

            marker.prsa.position = V3(point.x, point.y, waterHeight);
        }
    }
}
