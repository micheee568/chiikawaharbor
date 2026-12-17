import {StormHarborSceneModel} from "./StormHarborSceneModel";
import {StormHarborSceneController} from "./StormHarborSceneController";

const StormHarbor = {
    SceneModelClass: StormHarborSceneModel,
    SceneControllerClass: StormHarborSceneController,
    ComponentClass: undefined,
    
    Description: {
        title: "Chiikawa Storm Harbor",
        summary: "help Chiikawa collect stuff and rescue Usagi and Hachiware before the storm! :-)",
        features: [] as string[],
        controls: [] as string[],
    },
};
export default StormHarbor;
