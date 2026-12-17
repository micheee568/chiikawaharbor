import {AppState, NodeTransform3D, V3} from "../../anigraph";
import {ASceneModel3D} from "../../anigraph/starter/Scene3D/ASceneModel3D";


export class StormHarborSceneModel extends ASceneModel3D {

    initAppState(appState: AppState): void {
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -20, 6), V3(0, 0, 1), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
    }

    timeUpdate(t: number): void {
    }
}
