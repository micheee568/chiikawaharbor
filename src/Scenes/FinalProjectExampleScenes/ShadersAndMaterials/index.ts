import {ShadersAndMaterialsSceneModel} from "./ShadersAndMaterialsSceneModel";
import {ShadersAndMaterialsSceneController} from "./ShadersAndMaterialsSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const ShadersAndMaterials = {
    SceneModelClass: ShadersAndMaterialsSceneModel,
    SceneControllerClass: ShadersAndMaterialsSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Shaders and Materials",
        summary: "Lab Cat (textured), a dragon (colored per vertex) and a sphere (one color), all drawn with one custom shader (`public/shaders/examplematerial/`), each with its own material.",
        features: [
            "Writing a vertex and fragment shader: uniforms, varyings, vertex colors (`USE_COLOR`), the `pointLights` array, Blinn-Phong lighting",
            "A shader model (a factory for materials) and materials (instances with their own uniforms and textures)",
            "Tying uniforms to controls with `attachUniformToAppState`; setting per-material values with `setTexture` and `setUniformColor`",
            "The same shader loaded the long way, with every step written out (the sphere)",
            "A uniform that changes every frame (`time`), and a vertex shader that moves vertices (the wobble)",
            "Several point lights, including lights added while the scene runs",
        ],
        controls: [
            "L adds a light in front of the camera (in the NewLightColor color); C removes the added lights",
            "BlinnPhong folder, wobble sliders, vertexColorAmount and useViewLight in the control panel",
            "Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly",
        ],
    },
};
export default ShadersAndMaterials;
