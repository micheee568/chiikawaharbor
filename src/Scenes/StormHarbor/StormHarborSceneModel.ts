import {ACameraModel3D, AppState, APointLightModel3D, AShaderMaterial, AssetManager, Color, GetAppState, NodeTransform3D, Quaternion, V3, Vec3} from "../../anigraph";
import {ASceneModel3D} from "../../anigraph/starter/Scene3D/ASceneModel3D";
import {HarborObjectShaderModel} from "./objects/HarborObjectShaderModel";
import {PropModel} from "./objects/PropModel";
import {CharacterModel} from "./characters/CharacterModel";
import {Chiikawa} from "./characters/CharacterSpecs";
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
    WaterControls,
    WeatherControls,
    Palette,
    CHIIKAWA_SCALE
} from "./StormHarborConstants";
import {RainModel} from "./weather/RainModel";
import {SprayModel} from "./weather/SprayModel";
import {Lightning, THUNDER_SOUNDS} from "./weather/Lightning";
import {AudioManager} from "../../anigraph/audio/AAudioManager";
import {ChaseCamera} from "./boat/ChaseCamera";
import {BuoyancyPointModel} from "./boat/BuoyancyPointModel";
import {WaterShaderModel} from "./water/WaterShaderModel";
import {reflectedCameraPose} from "./water/Reflection";
import {WaveProbeModel} from "./water/WaveProbeModel";

export class StormHarborSceneModel extends ASceneModel3D {

    boat!: BoatModel;
    buoyancyMarkers: BuoyancyPointModel[] = [];

    stormLevel: number = 0;
    // BOATTT
    chaseCameraActive: boolean = false;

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

    spray!: SprayModel;

    lastWeatherTime?: number;

    lightning!: Lightning;

    ambientSoundStarted = false;

    // follows stormLevel smoothly, so the fog thickens gradually
    weatherStorm: number = 0;

    // read by the controller's fog pass every frame
    fogSettings = {
        color: V3(0.45, 0.52, 0.6), density: 0.004, heightFalloff: 8, waterLevel: WATER_LEVEL,
        outlineWidth: 1.5, outlineStrength: 0.85, flash: 0,
    };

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
        appState.addColorControl(WaterControls.WaterColor, Color.FromString("#0d2a3a"));
        appState.addSliderIfMissing(WaterControls.ReflectionDistortion, 0.05, 0, 0.2, 0.005);
        appState.addSliderIfMissing(WaterControls.ToonAmount, 1, 0, 1, 0.01);
        appState.addSliderIfMissing(WaterControls.ToonBands, 3, 2, 6, 1);
        appState.addSliderIfMissing(WaterControls.FoamAmount, 0.5, 0, 1, 0.01);
        appState.addCheckboxControl(WaterControls.ShowWaveProbes, false);
    }

    initBoatControls(appState: AppState) {
        appState.addSliderIfMissing(BoatControls.Thrust, 6, 0, 20, 0.1);
        appState.addSliderIfMissing(BoatControls.TurnRate, 1.2, 0, 4, 0.05);
        appState.addCheckboxControl(BoatControls.SmoothCamera, true);
        appState.addSliderIfMissing(BoatControls.CameraLag, 0.35, 0.05, 1, 0.01);
        appState.addSliderIfMissing(BoatControls.WindStrength, 1, 0, 5, 0.1);
        appState.addCheckboxControl(BoatControls.ShowBuoyancyPoints, false);
        appState.addCheckboxControl(BoatControls.FloatOn, true);
    }

    initWeatherControls(appState: AppState) {
        appState.addSliderIfMissing(WeatherControls.RainAmount, 1, 0, 1, 0.01);
        appState.setSelectionControl(WeatherControls.FogDebugView, FOG_DEBUG_VIEWS[0], FOG_DEBUG_VIEWS);
        appState.addCheckboxControl(WeatherControls.FogOn, true);
        appState.addSliderIfMissing(WeatherControls.FogDensityScale, 1, 0, 3, 0.01);
        appState.addCheckboxControl(WeatherControls.OutlinesOn, true);
        appState.addSliderIfMissing(WeatherControls.OutlineWidth, 1.5, 0.5, 3, 0.1);
        appState.addCheckboxControl(WeatherControls.LightningOn, true);
    }

    initGameplayControls(appState: AppState) {
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await HarborObjectShaderModel.Load();
        await RainModel.LoadShaderModel();
        await SprayModel.LoadShaderModel();
        await AssetManager.loadTexture("./images/gradientParticle.png", "rainDrop");
        for (const name of ["rain_loop", ...THUNDER_SOUNDS]) {
            try {
                await AudioManager.LoadSound(name, `./sounds/${name}.mp3`);
            } catch (e) {
                console.warn(`Missing sound ./sounds/${name}.mp3`, e);
            }
        }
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
        this.chiikawa = CharacterModel.CreateCharacter(Chiikawa, color =>
            this.registerObjectMaterial(HarborObjectShaderModel.Instance.CreateCharacterMaterial(color)));
        this.chiikawa.prsa.position = V3(-0.9, 0, 1.3);
        this.chiikawa.prsa.scale = CHIIKAWA_SCALE;
        this.boat.addChild(this.chiikawa);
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
        this.lightning = new Lightning(this);
        const start = () => this.startAmbientSound();
        window.addEventListener("keydown", start, {once: true});
        window.addEventListener("pointerdown", start, {once: true});
    }

    startAmbientSound() {
        const rain = AudioManager.getSound("rain_loop");
        if (this.ambientSoundStarted || !rain) {
            return;
        }
        this.ambientSoundStarted = true;
        rain.loop(true);
        rain.volume(0);
        rain.play();
    }

    updateLightning(t: number) {
        this.lightning.enabled = GetAppState().getState(WeatherControls.LightningOn) ?? true;
        this.lightning.update(t, this.stormLevel);
        this.fogSettings.flash = this.lightning.brightness;
        this.moonLight.intensity = 1 + 4 * this.lightning.brightness;
        AudioManager.getSound("rain_loop")?.volume(0.15 + 0.85 * this.weatherStorm);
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
        this.updateLightning(t);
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
        this.fogSettings.outlineWidth = appState.getState(WeatherControls.OutlineWidth) ?? 1.5;
        this.fogSettings.outlineStrength = (appState.getState(WeatherControls.OutlinesOn) ?? true) ? 0.85 : 0;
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
