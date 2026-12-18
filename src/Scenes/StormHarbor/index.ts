import {StormHarborSceneModel} from "./StormHarborSceneModel";
import {StormHarborSceneController} from "./StormHarborSceneController";

const StormHarbor = {
    SceneModelClass: StormHarborSceneModel,
    SceneControllerClass: StormHarborSceneController,
    ComponentClass: undefined,
    Description: {
        title: "Chiikawa Storm Harbor",
        summary: "Help Chiikawa collect snacks and rescue friends around the harbor before the storm hits.",
        features:[
            "Shared object shader with a reflection clip plane",
            "WaveSet: one wave function shared by the GPU and CPU"
        ]as string[],
        controls:[
            "Debug camera: use the keyboard controls to navigate the scene, drag to look around, and scroll to zoom",
            "StormLevel slider: adjusts storm intensity"
        ]as string[],
    },
};
export default StormHarbor;
//meow