import {Quaternion, V3} from "../../anigraph";

//turns y-up skybox img to z-up world
export const SKYBOX_ROTATION = Quaternion.RotationX(Math.PI / 2);

export const FRESNEL_BIAS = 0.05;
export const WATER_LEVEL = 0; //height of mean water surface
export const HARBOR_HALF_SIZE = 60; 
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 400;
export const WIND_DIRECTION = V3(0.8, -0.6, 0);
export const SharedControls = {StormLevel: "StormLevel"};
export const WaterControls = {ShowWaveProbes: "ShowWaveProbes", WaterColor: "WaterColor", ReflectionDistortion: "ReflectionDistortion"};
export const BoatControls = {};
export const WeatherControls = {RainAmount: "RainAmount"};
export const GameplayControls = {};
