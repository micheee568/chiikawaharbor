import {AInteractionEvent, AKeyboardInteraction, ALabel} from "../../../anigraph";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {ADebugInteractionMode} from "../../../anigraph/starter";
import {ShadersAndMaterialsSceneModel} from "./ShadersAndMaterialsSceneModel";

/** The Debug camera controls, plus L (add a light at the camera) and C (clear the added lights). */
@ALabel("fpexamples.shadersandmaterials.LightsMode")
export class LightsMode extends ADebugInteractionMode {
    get owner(): ShadersAndMaterialsSceneController {
        return this._owner as ShadersAndMaterialsSceneController;
    }

    onKeyDown(event: AInteractionEvent, interaction: AKeyboardInteraction): void {
        // Keep the Debug mode's keys (W/A/S/D/R/F fly the camera).
        super.onKeyDown(event, interaction);
        if (event.key === "l" || event.key === "L") {
            this.owner.model.addLightAtCamera();
        } else if (event.key === "c" || event.key === "C") {
            this.owner.model.removeAddedLights();
        }
    }
}

/**
 * # Shaders and materials: the scene controller
 *
 * The scene uses only engine node classes (`ALoadedModel3D`, `AMeshModel3D`, `AVisiblePointLightModel3D`), which have
 * built-in views, so there are no model→view specs to add.
 */
export class ShadersAndMaterialsSceneController extends ASceneController3D {
    get model(): ShadersAndMaterialsSceneModel {
        return this._model as ShadersAndMaterialsSceneModel;
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    initInteractions(): void {
        super.initInteractions();
        this.defineInteractionMode("Lights", new LightsMode(this));
        this.setCurrentInteractionMode("Lights");
    }
}
