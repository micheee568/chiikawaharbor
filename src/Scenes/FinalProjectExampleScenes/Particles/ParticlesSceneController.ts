import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {
    ExampleBotView,
    ExampleParticleStreamModel,
    ExampleParticleStreamView,
    ExampleOrbitParticlesModel,
    ExampleOrbitParticlesView,
    ExampleTerrainModel,
    ExampleTerrainView,
} from "../common";
import {ParticlesSceneModel} from "./ParticlesSceneModel";
import {CirclingBotModel} from "./nodes";

/** # Particles: the scene controller. Registers the views; the Debug camera is the only interaction mode. */
export class ParticlesSceneController extends ASceneController3D {
    get model(): ParticlesSceneModel {
        return this._model as ParticlesSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExampleParticleStreamModel, ExampleParticleStreamView);
        this.addModelViewSpec(ExampleOrbitParticlesModel, ExampleOrbitParticlesView);
        this.addModelViewSpec(CirclingBotModel, ExampleBotView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }
}
