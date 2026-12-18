import {AppState, APointLightModel3D, AShaderMaterial, AssetManager, Color, GetAppState, NodeTransform3D, V3, Vec3} from "../../anigraph";
import {ASceneModel3D} from "../../anigraph/starter/Scene3D";
import {HarborObjectShaderModel} from "./objects/HarborObjectShaderModel";
import {PropModel} from "./objects/PropModel";
import {WaveSet} from "./waves/WaveSet";
import {WaterModel} from "./water/WaterModel";
import {BoatModel} from "./boat/BoatModel";
import {
    BoatCamera,
    BoatControls,
    CAMERA_FAR,
    CAMERA_NEAR,
    FOG_DEBUG_VIEWS,
    HARBOR_HALF_SIZE,
    SharedControls,
    WATER_LEVEL,
    WeatherControls
} from "./StormHarborConstants";
import {RainModel} from "./weather/RainModel";
import {SprayModel} from "./weather/SprayModel";
import {ChaseCamera} from "./boat/ChaseCamera";
import {WaterShaderModel} from "./water/WaterShaderModel";

export class StormHarborSceneModel extends ASceneModel3D {

    boat!: BoatModel;

    stormLevel: number = 0;
    // BOATTT
    chaseCameraActive: boolean = false;

    //stuff thats partially under the water
    clippedMaterials: AShaderMaterial[] = [];

    moonLight!: APointLightModel3D;

    waves!: WaveSet;

    water!: WaterModel;

    rain!: RainModel;

    spray!: SprayModel;

    lastWeatherTime?: number;

    // follows stormLevel smoothly, so the fog thickens gradually
    weatherStorm: number = 0;

    // read by the controller's fog pass every frame
    fogSettings = {color: V3(0.45, 0.52, 0.6), density: 0.004, heightFalloff: 8, waterLevel: WATER_LEVEL};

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
    }

    initWeatherControls(appState: AppState) {
        appState.addSliderIfMissing(WeatherControls.RainAmount, 1, 0, 1, 0.01);
        appState.setSelectionControl(WeatherControls.FogDebugView, FOG_DEBUG_VIEWS[0], FOG_DEBUG_VIEWS);
        appState.addCheckboxControl(WeatherControls.FogOn, true);
        appState.addSliderIfMissing(WeatherControls.FogDensityScale, 1, 0, 3, 0.01);
    }

    initGameplayControls(appState: AppState) {
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await HarborObjectShaderModel.Load();
        await RainModel.LoadShaderModel();
        await SprayModel.LoadShaderModel();
        await AssetManager.loadTexture("./images/gradientParticle.png", "rainDrop");
        await WaterShaderModel.Load();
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
        const boatMaterial = HarborObjectShaderModel.Instance.CreateMaterial(
            undefined,
            Color.FromString("#8a6f50")
        );

        this.boat = BoatModel.CreateBoat(boatMaterial);
        this.boat.transform.setPosition(V3(0, 0, WATER_LEVEL));
        this.addNode(this.boat);

        for (const partMaterial of this.boat.materials()){ this.registerObjectMaterial(partMaterial); }
        this.chaseCamera = new ChaseCamera();
    }

    initWeather() {
        this.rain = RainModel.Create(AssetManager.getTexture("rainDrop"));
        this.addNode(this.rain);
        this.spray = SprayModel.Create(AssetManager.getTexture("rainDrop"));
        this.addNode(this.spray);
        this.rain.onHitWater = (position) => {
            // only a few hits splash, so the spray pool is not used up by rain alone
            if (this.spray.random.rand() < 0.1) {
                this.spray.emit(position, V3(0, 0, 0), Math.PI / 4, 2, 0.35, 0.05, 1.8);
            }
        };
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
        this.spray.cameraRight = this.camera.right;
        this.spray.cameraUp = this.camera.up;
        this.updateFog(dt);
        this.emitBowSpray();
        this.spray.step(dt, this.waves, t);
        this.spray.timeUpdate(t);
    }

    updateFog(dt: number) {
        const tau = 2;
        this.weatherStorm += (this.stormLevel - this.weatherStorm) * (1 - Math.exp(-dt / tau));
        const w = this.weatherStorm;
        const appState = GetAppState();
        const on = appState.getState(WeatherControls.FogOn) ?? true;
        const scale = appState.getState(WeatherControls.FogDensityScale) ?? 1;
        this.fogSettings.density = on ? (0.004 + (0.05 - 0.004) * w) * scale : 0;
        const calm = V3(0.45, 0.52, 0.6), storm = V3(0.2, 0.22, 0.25);
        this.fogSettings.color = calm.plus(storm.minus(calm).times(w));
    }

    emitBowSpray() {
        // todo: update when boat done
        const boat = (this as any).boat;
        if (typeof boat?.bowWorldPosition !== "function" || Math.abs(boat.speed) <= 2) {
            return;
        }
        const speed = Math.abs(boat.speed);
        const forward: Vec3 = boat.forwardDirection();
        const port = V3(-forward.y, forward.x, 0);
        const count = Math.round(speed * (0.5 + this.stormLevel));
        const bow: Vec3 = boat.bowWorldPosition();
        for (const side of [1, -1]) {
            const base = port.times(side * (1 + 0.2 * speed)).plus(V3(0, 0, 1.5 + 0.15 * speed));
            this.spray.emit(bow, base, Math.PI / 6, count, 0.8, 0.12, 1.5);
        }
    }

    updateGameplay(t: number) {
    }

    setBoatInput(throttle: number, rudder: number){ this.boat.setInput(throttle, rudder); }

    orbitChaseCamera(dYaw: number, dPitch: number){ this.chaseCamera.addOrbit(dYaw, dPitch); }

    zoomChaseCamera(factor: number){ this.chaseCamera.zoom(factor); }
}
