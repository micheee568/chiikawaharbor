import {Color, Quaternion, V3} from "../../anigraph";

//turns y-up skybox img to z-up world
export const SKYBOX_ROTATION = Quaternion.RotationX(Math.PI / 2);

export const FRESNEL_BIAS = 0;
export const REFLECTION_STRENGTH = 0.5;
export const WATER_LEVEL = 0; //height of mean water surface
export const HARBOR_HALF_SIZE = 60;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 400;
export const WIND_DIRECTION = V3(0.8, -0.6, 0);
export const CHIIKAWA_SCALE = 0.8;
export const SharedControls = {StormLevel: "StormLevel"};
export const WaterControls = {ShowWaveProbes: "ShowWaveProbes", WaterColor: "WaterColor", ReflectionDistortion: "ReflectionDistortion", ToonAmount: "ToonAmount", ToonBands: "ToonBands", FoamAmount: "FoamAmount"};
export const WeatherControls = {
    RainAmount: "RainAmount",
    FogDebugView: "FogDebugView",
    FogOn: "FogOn",
    FogDensityScale: "FogDensityScale",
    OutlinesOn: "OutlinesOn",
    OutlineWidth: "OutlineWidth",
    LightningOn: "LightningOn",
};
export const FOG_DEBUG_VIEWS = ["Final", "LinearDepth", "WorldHeight", "Outlines"];
export const OUTLINE_COLOR = V3(0x2b, 0x22, 0x33).times(1 / 255);
export const GameplayControls = {};
export const BoatCamera = {Distance: 9, Height: 3.5, LookHeight: 1};
export const BoatControls = {Thrust: "Thrust", TurnRate: "TurnRate", SmoothCamera: "SmoothCamera",
    CameraLag: "CameraLag", WindStrength: "WindStrength", ShowBuoyancyPoints: "ShowBuoyancyPoints",
    FloatOn: "FloatOn"};
export const Boat = {ReverseFactor: 0.5, LinearDrag: 0.5, QuadDrag: 0.1, TurnSpeedRef: 3, WallMargin: 3};

//for chiikawa
export const Palette = {
    cream: Color.FromString("#fff6e6"),
    blush: Color.FromString("#ffb3c1"),
    sky: Color.FromString("#9cc8f0"),
    butter: Color.FromString("#ffe27a"),
    caramel: Color.FromString("#b9773a"),
    nori: Color.FromString("#2e3b33"),
    ink: Color.FromString("#2b2233"),
    lilac: Color.FromString("#c9b8e8"),
    mint: Color.FromString("#bfe8d4"),
};
