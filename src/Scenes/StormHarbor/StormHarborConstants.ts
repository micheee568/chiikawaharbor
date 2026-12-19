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
export const CHIIKAWA_SCALE = 2.5;
export const SharedControls = {StormLevel: "StormLevel"};
export const WaterControls = {ShowWaveProbes: "ShowWaveProbes", WaterColor: "WaterColor", ReflectionDistortion: "ReflectionDistortion", ToonAmount: "ToonAmount", ToonBands: "ToonBands", FoamAmount: "FoamAmount"};
export const BoatControls = {};
export const WeatherControls = {RainAmount: "RainAmount"};
export const GameplayControls = {};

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
