import {AppState, AShaderMaterial, ATexture, Color, GetAppState} from "../../../anigraph";
import {ABlinnPhongShaderModel} from "../../../anigraph/rendering/shadermodels";

/**
 * # A shader model for the scene's custom shader
 *
 * A **shader model** holds one compiled shader program (here `public/shaders/examplematerial/`) and is a factory for
 * **materials**: each `CreateMaterial()` call returns a new material, an instance of the program with its own uniform
 * values and textures. Give each node its own material, and set per-node uniforms on it.
 *
 * This class extends the engine's `ABlinnPhongShaderModel`, which already sets the lighting uniforms (`ambient`,
 * `diffuse`, `specular`, `specularExp`). It adds:
 * - `AddAppState`: the control-panel controls for the shader's own uniforms;
 * - `CreateMaterial`: ties each new material's uniforms to those controls, and sets its texture and tint.
 *
 * Load it in `PreloadAssets` with `await ExampleMaterialShaderModel.CreateModel("examplematerial")`.
 */
export class ExampleMaterialShaderModel extends ABlinnPhongShaderModel {
    /**
     * Control-panel names. Here each control has the same name as the uniform it drives, which keeps
     * `attachUniformToAppState(name)` short; they can differ (`attachUniformToAppState(uniform, control)`).
     */
    static Controls = {
        WobbleAmount: "wobbleAmount",
        WobbleFrequency: "wobbleFrequency",
        WobbleSpeed: "wobbleSpeed",
        VertexColorAmount: "vertexColorAmount",
        UseViewLight: "useViewLight",
    };

    /** Adds the controls this shader's materials read. Call it from the scene model's `initAppState`. */
    static AddExampleControls(appState: AppState) {
        // The engine's Blinn-Phong folder: ambient, diffuse, specular and specularExp sliders.
        ABlinnPhongShaderModel.AddAppState();
        const C = ExampleMaterialShaderModel.Controls;
        appState.addSliderIfMissing(C.WobbleAmount, 0.01, 0, 0.1, 0.001);
        appState.addSliderIfMissing(C.WobbleFrequency, 20, 0, 100, 0.1);
        appState.addSliderIfMissing(C.WobbleSpeed, 4, -20, 20, 0.1);
        appState.addSliderIfMissing(C.VertexColorAmount, 1, 0, 1, 0.01);
        appState.addCheckboxControl(C.UseViewLight, true);
    }

    /**
     * Creates a material.
     * @param texture the diffuse texture, or undefined for none
     * @param tint a color multiplied into the surface color (white leaves it unchanged)
     */
    CreateMaterial(texture?: ATexture, tint: Color = Color.White()): AShaderMaterial {
        // The parent sets default lighting uniform values.
        const mat = super.CreateMaterial();

        // Tie the lighting uniforms to the shared BlinnPhong sliders...
        ABlinnPhongShaderModel.attachMaterialUniformsToAppState(mat);
        // ...and each of this shader's uniforms to its control. The uniform takes the control's value now, and again
        // whenever the control changes.
        for (const name of Object.values(ExampleMaterialShaderModel.Controls)) {
            mat.attachUniformToAppState(name);
        }

        // Per-material values: each node's material can have its own.
        mat.setTexture("diffuse", texture);
        mat.setUniformColor("tint", tint);
        mat.setUniform("time", 0);
        return mat;
    }

    /** The current value of a control, for code that wants to read one directly. */
    static ControlValue(name: string) {
        return GetAppState().getState(name);
    }
}
