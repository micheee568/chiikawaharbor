import {Color} from "../../anigraph";
import {ASceneController3D} from "../../anigraph/starter/Scene3D/ASceneController3D";
import {StormHarborSceneModel} from "./StormHarborSceneModel";

export class StormHarborSceneController extends ASceneController3D {
    
    get model(): StormHarborSceneModel {
        return this._model as StormHarborSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.setClearColor(Color.FromString("#2a3038")); //dark gray
    }

    initInteractions(): void {
        super.initInteractions();
    }
}
