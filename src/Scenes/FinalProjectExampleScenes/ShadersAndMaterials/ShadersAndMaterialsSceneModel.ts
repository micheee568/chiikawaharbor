import {
    AMeshModel3D,
    AppState,
    AShaderMaterial,
    AssetManager,
    AVisiblePointLightModel3D,
    Color,
    GetAppState,
    NodeTransform3D,
    Quaternion,
    V3,
    VertexArray3D,
} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {ALoadedModel3D} from "../../../anigraph/scene/nodes/loaded/ALoadedModel3D";
import {ExampleMaterialShaderModel} from "./ExampleMaterialShaderModel";
import {CreateMaterialTheLongWay, LoadShaderTheLongWay} from "./UnabridgedShaderLoading";

const Controls = {
    NewLightColor: "NewLightColor",
};

/**
 * # Shaders and materials: the scene model
 *
 * Three objects drawn with one custom shader (`public/shaders/examplematerial/`), each with its own material:
 * - **Lab Cat**: a loaded model with a texture;
 * - **the dragon**: a loaded model with a color at every vertex (no texture);
 * - **a sphere**: a mesh made in code, whose material is built "the long way" (see `UnabridgedShaderLoading.ts`).
 *
 * The scene model also keeps the materials' `time` uniform current (`timeUpdate`) and adds or removes lights
 * (`addLightAtCamera`, `removeAddedLights`; the controller calls these on L and C).
 */
export class ShadersAndMaterialsSceneModel extends ASceneModel3D {
    /** The shader model (material factory) for the custom shader. */
    shaderModel!: ExampleMaterialShaderModel;
    /** Every material made from the custom shader; each needs its `time` uniform updated. */
    materials: AShaderMaterial[] = [];
    /** Lights added with the L key. */
    addedLights: AVisiblePointLightModel3D[] = [];

    initAppState(appState: AppState): void {
        ExampleMaterialShaderModel.AddExampleControls(appState);
        appState.addColorControl(Controls.NewLightColor, Color.FromString("#ffcc88"));
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        // Loads `public/shaders/examplematerial/examplematerial.{vert,frag}.glsl` and makes a model of our class.
        this.shaderModel = await ExampleMaterialShaderModel.CreateModel("examplematerial") as ExampleMaterialShaderModel;
        // The same shader files, loaded with every step written out.
        await LoadShaderTheLongWay();

        await AssetManager.loadModelAsset("LabCat");
        await AssetManager.loadModelAsset("dragon");
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -5, 2.2), V3(0, 0, 0.7), V3(0, 0, 1)));
    }

    initScene(): void {
        // Light 0: follows the camera. The `useViewLight` checkbox turns it off in the shader.
        this.addViewLight();
        // Light 1: a fixed blue light to the left, drawn as a small sphere so you can see where it is.
        const blue = new AVisiblePointLightModel3D(new NodeTransform3D(V3(-2.6, -1.5, 2.0)),
            Color.FromString("#6688ff"), 1, 1, 1);
        blue.radius = 0.15; // the size of the sphere drawn at the light
        this.addNode(blue);

        // Lab Cat: textured. `createModelFromAsset` sets the asset's texture on the material as "diffuse".
        const catMaterial = this.shaderModel.CreateMaterial();
        const labCat = AssetManager.createModelFromAsset("LabCat", ALoadedModel3D, catMaterial);
        labCat.setTransform(new NodeTransform3D(V3(-1.6, 0, 0), Quaternion.RotationZ(Math.PI), 1.3));
        this.addNode(labCat);
        this.materials.push(catMaterial);

        // The dragon: vertex colors. The asset is registered with vertex colors, so `createModelFromAsset` sets
        // `material.usesVertexColors = true`, which makes Three.js define USE_COLOR in the shader.
        const dragonMaterial = this.shaderModel.CreateMaterial(undefined, Color.White());
        const dragon = AssetManager.createModelFromAsset("dragon", ALoadedModel3D, dragonMaterial);
        dragon.setTransform(new NodeTransform3D(V3(0.3, 0.3, 0), undefined, 1.6));
        this.addNode(dragon);
        this.materials.push(dragonMaterial);

        // A sphere made in code, with a material whose uniforms are set by hand.
        const sphereMaterial = CreateMaterialTheLongWay(Color.FromString("#b8503c"));
        const sphere = new AMeshModel3D();
        sphere.setVerts(VertexArray3D.Sphere(0.6, 64, 32));
        sphere.setMaterial(sphereMaterial);
        sphere.setTransform(new NodeTransform3D(V3(2.0, 0, 0.6)));
        this.addNode(sphere);
        this.materials.push(sphereMaterial);
    }

    /** Adds a light just in front of the camera, in the color of the NewLightColor control. */
    addLightAtCamera() {
        const color: Color = GetAppState().getState(Controls.NewLightColor) ?? Color.White();
        // One unit in front of the camera, so its sphere doesn't cover the whole view.
        const position = this.camera.position.plus(this.camera.forward.times(1));
        const light = new AVisiblePointLightModel3D(new NodeTransform3D(position), color, 1, 1, 1);
        light.radius = 0.05;
        this.addNode(light);
        this.addedLights.push(light);
    }

    /** Removes every light added with {@link addLightAtCamera}. */
    removeAddedLights() {
        for (const light of this.addedLights) {
            light.release();
        }
        this.addedLights = [];
    }

    /** Uniforms that change every frame are set every frame. */
    timeUpdate(t: number): void {
        for (const material of this.materials) {
            material.setUniform("time", t);
        }
    }
}
