import {StormHarborSceneModel} from "./StormHarborSceneModel";
import {StormHarborSceneController} from "./StormHarborSceneController";

const StormHarbor = {
    SceneModelClass: StormHarborSceneModel,
    SceneControllerClass: StormHarborSceneController,
    ComponentClass: undefined,
    Description: {
        title: "Chiikawa Storm Harbor",
        summary: "Chiikawa boat simulation in storm harbor.",
        features:[
            "Chiikawa steers the boat on the cabin roof",
            "One multi-wave function shared by the GPU and CPU, so floating things sit on the drawn water",
            "Storm water: waves, planar reflection, Fresnel, ripples, foam and toon shading",
            "Drivable boat that floats on the waves, bobbing and tilting with a damped spring, with a chase camera",
            "Rain streaks and bow spray that splash on the water",
            "Height fog that thickens as the storm strength increases",
            "Wave probes and buoyancy markers to check the CPU waves against the drawn water"
        ]as string[],
        controls:[
            "W / Up and S / Down: throttle forward and reverse",
            "A / Left and D / Right: steer (the boat only turns while moving)",
            "C: switch between the chase camera and the debug camera",
            "Drag to adjust the chase camera, scroll to zoom",
            "StormLevel slider: adjusts storm intensity",
            "Water sliders and color: water color, reflection distortion, toon amount, toon bands, foam amount",
            "Show Wave Probes: shows balls at the CPU wave height",
            "Boat controls: thrust, turn rate, smooth camera, camera lag, wind strength, float on/off, show buoyancy points",
            "Weather controls: rain amount, fog on/off, fog density"
        ]as string[],
    },
};
export default StormHarbor;