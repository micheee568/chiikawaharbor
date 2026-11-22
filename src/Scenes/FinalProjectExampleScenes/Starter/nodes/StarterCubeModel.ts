import {
    ANodeModel3D,
    AObjectState,
    AppState,
    ASerializable,
    AssetManager,
    GetAppState,
    Quaternion,
} from "../../../../anigraph";
import {ABlinnPhongShaderModel} from "../../../../anigraph/rendering/shadermodels";

/**
 * # An example node model: a spinning, textured cube
 *
 * This class shows every part a node model usually has. Replace it with your own:
 * - `ControlKeys` and `SetAppState`: the control-panel controls this node reads.
 * - `PreloadAssets`: the files this node needs (a shader and a texture).
 * - the constructor: sets up this node's state and material. (Its *geometry* is built by its view,
 *   {@link StarterCubeView}, from `size`.)
 * - `timeUpdate`: its per-frame behavior.
 *
 * Every node model class needs `@ASerializable` with a label that is unique across the whole app.
 */
@ASerializable("fpexamples.starter.StarterCubeModel")
export class StarterCubeModel extends ANodeModel3D {
    /** Names of this node's control-panel entries. Read them with `GetAppState().getState(...)`. */
    static ControlKeys = {
        SpinSpeed: "CubeSpinSpeed",
        Size: "CubeSize",
    };

    /** The name we load the cube's texture under (see `PreloadAssets`). */
    static TEXTURE_NAME = "starterCubeTexture";
    /** The name of the engine's Blinn-Phong shader (`public/shaders/blinnphong/`). */
    static SHADER_NAME = "blinnphong";

    /**
     * The cube's edge length, in world units. Because it is an `@AObjectState`, changing it automatically tells the
     * cube's views to `update()`, and the view rebuilds the geometry. (`@AObjectState` fields can't have initializers;
     * set them in the constructor.)
     */
    @AObjectState size!: number;

    /** The cube's spin angle about the z (up) axis, in radians. */
    angle: number = 0;
    /** The time of the previous frame, to compute how much time passed between frames. */
    lastTime?: number;

    /**
     * Adds this node's controls to the control panel. The scene model calls it from `initAppState`. It is static
     * because `initAppState` runs before any node exists.
     */
    static SetAppState(appState: AppState) {
        // A slider: name, initial value, min, max, step size. Read every frame in timeUpdate.
        appState.addSliderIfMissing(StarterCubeModel.ControlKeys.SpinSpeed, 0.5, -3, 3, 0.01);
        // Another slider. This one is *subscribed to* in the constructor instead of read every frame.
        appState.addSliderIfMissing(StarterCubeModel.ControlKeys.Size, 1, 0.2, 2, 0.01);
    }

    /**
     * Loads what this node needs, before the scene is built. The scene model calls it from its own `PreloadAssets`.
     */
    static async PreloadAssets() {
        // A shader model is a factory for materials. This registers the engine's Blinn-Phong shader under its name.
        await AssetManager.addShaderMaterialModel(StarterCubeModel.SHADER_NAME, ABlinnPhongShaderModel);
        // Paths are relative to the `public/` folder.
        await AssetManager.loadTexture("./images/LabCatSitsSquareSmall.jpg", StarterCubeModel.TEXTURE_NAME);
    }

    /** Model classes must be constructible with no arguments. */
    constructor() {
        super();
        this.size = GetAppState().getState(StarterCubeModel.ControlKeys.Size) ?? 1;

        // A material is one instance of a shader, with its own uniform values and textures.
        const material = AssetManager.CreateShaderMaterial(StarterCubeModel.SHADER_NAME);
        // Sets the shader's `diffuseMap` sampler (and `diffuseMapProvided` to true).
        material.setTexture("diffuse", AssetManager.getTexture(StarterCubeModel.TEXTURE_NAME));
        this.setMaterial(material);

        // Resize the cube whenever the Size slider moves. `subscribeToAppState` keeps the listener with this node, so
        // it is removed if the node is released.
        this.subscribeToAppState(StarterCubeModel.ControlKeys.Size, (v: number) => {
            this.size = v;
        });
    }

    /**
     * The per-frame update: spin about the up (z) axis at the speed set in the control panel.
     * @param t the current time, in seconds
     */
    timeUpdate(t: number, ...args: any[]) {
        super.timeUpdate(t, ...args);
        const dt = this.lastTime === undefined ? 0 : t - this.lastTime;
        this.lastTime = t;

        // Read the control where it is used.
        const spinSpeed: number = GetAppState().getState(StarterCubeModel.ControlKeys.SpinSpeed) ?? 0;
        this.angle += spinSpeed * dt;

        // `prsa` is this node's live transform (position, rotation, scale, anchor). Editing it redraws its views.
        // Rotations are applied right to left: first a small tilt about x (so the spin is easier to see), then the
        // spin about z.
        this.prsa.rotation = Quaternion.RotationZ(this.angle).times(Quaternion.RotationX(0.3));
    }
}
