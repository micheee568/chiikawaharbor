import {V3} from "../../anigraph";

export const WATER_LEVEL = 0; //height of mean water surface
export const HARBOR_HALF_SIZE = 60; 
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 400;
export const WIND_DIRECTION = V3(0.8, -0.6, 0);
export const SharedControls = {StormLevel: "StormLevel"};
export const WaterControls = {};
export const WeatherControls = {
    RainAmount: "RainAmount",
    FogDebugView: "FogDebugView",
    FogOn: "FogOn",
    FogDensityScale: "FogDensityScale",
};
export const FOG_DEBUG_VIEWS = ["Final", "LinearDepth", "WorldHeight"];
export const GameplayControls = {};
export const BoatCamera = {Distance: 9, Height: 3.5, LookHeight: 1};
export const BoatControls = {Thrust: "Thrust", TurnRate: "TurnRate", SmoothCamera: "SmoothCamera", CameraLag: "CameraLag"};
export const Boat = {ReverseFactor: 0.5, LinearDrag: 0.5, QuadDrag: 0.1, TurnSpeedRef: 3, WallMargin: 3};