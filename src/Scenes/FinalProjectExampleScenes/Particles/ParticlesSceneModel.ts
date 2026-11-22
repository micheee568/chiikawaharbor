import {AppState, AssetManager, Color, GetAppState, NodeTransform3D, V3} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {
    ExampleCharacterMaterial,
    ExampleOrbitParticlesModel,
    ExampleParticleStreamModel,
    ExampleTerrainModel,
} from "../common";
import {CirclingBotModel} from "./nodes";

/** Names of this scene's control-panel entries. */
const Controls = {
    Speed: "Speed",
    Lifetime: "Lifetime",
    Size: "Size",
    StartColor: "StartColor",
    EndColor: "EndColor",
    UseTexture: "UseTexture",
};

/**
 * # Particles: the scene model
 *
 * Two particle systems from `../common/particles`:
 * - a **stream** of textured quads that start one at a time from the left, travel in a line to the right while
 *   changing color and fading out, then start over: an instanced particle system (one draw call for all the
 *   particles). Its settings are on the control panel.
 * - a **ring of spheres** orbiting a bot that walks around a circle: a particle system attached to another node as a
 *   child, so it moves with that node.
 */
export class ParticlesSceneModel extends ASceneModel3D {
    stream!: ExampleParticleStreamModel;
    bot!: CirclingBotModel;

    initAppState(appState: AppState): void {
        appState.addSliderIfMissing(Controls.Speed, 1.5, 0, 4, 0.01);
        appState.addSliderIfMissing(Controls.Lifetime, 4, 0.5, 8, 0.01);
        appState.addSliderIfMissing(Controls.Size, 0.4, 0.05, 1, 0.01);
        appState.addColorControl(Controls.StartColor, Color.FromString("#ffcc44"));
        appState.addColorControl(Controls.EndColor, Color.FromString("#3366ff"));
        appState.addCheckboxControl(Controls.UseTexture, true);
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        await ExampleOrbitParticlesModel.LoadShaderModel();
        // The engine's instanced particle shader (`public/shaders/instancedparticle/`).
        await ExampleParticleStreamModel.LoadShaderModel();
        // A soft round dot, white in the middle and transparent at the edges.
        await AssetManager.loadTexture("./images/gradientParticle.png", "particleDot");
        await AssetManager.loadTexture("./images/terrain/soil1.jpeg", "ground");
        await AssetManager.loadTexture("./images/catfaces/catface03.jpeg", "botFace");
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -9, 4), V3(0, 0, 1.2), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        const ground = ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 16, 16, 1);
        this.addNode(ground);

        // A stream of 12 particles starting at the left, 2 units above the ground, and traveling right (+x).
        this.stream = ExampleParticleStreamModel.Create(12, AssetManager.getTexture("particleDot"));
        this.stream.start = V3(-3, 0, 2);
        this.stream.direction = V3(1, 0, 0);
        this.addNode(this.stream);

        // A bot walking a circle, with a ring of spheres as its child.
        this.bot = CirclingBotModel.CreateCircling(AssetManager.getTexture("botFace"), 0.6, 4.5);
        this.addNode(this.bot);
        const ring = new ExampleOrbitParticlesModel(5, 0.08, Color.FromString("#66ddff"));
        ring.orbitRadius = 0.7;
        ring.orbitHeight = 0.9;
        this.bot.addChild(ring);

        // Apply the controls now, and again whenever one changes.
        this.applyStreamSettings();
        for (const name of Object.values(Controls)) {
            this.subscribeToAppState(name, () => this.applyStreamSettings());
        }
    }

    /**
     * Copies the controls into the stream. **UseTexture** switches the material's particle texture: with the dot
     * texture each quad looks like a soft round spot; without it you see the squares.
     */
    applyStreamSettings() {
        const s = (name: string) => GetAppState().getState(name);
        this.stream.speed = s(Controls.Speed);
        this.stream.lifetime = s(Controls.Lifetime);
        this.stream.size = s(Controls.Size);
        this.stream.startColor = s(Controls.StartColor);
        this.stream.endColor = s(Controls.EndColor);
        this.stream.material.particleTexture = s(Controls.UseTexture) ? AssetManager.getTexture("particleDot") : undefined;
    }

    /** Steps every node, children included (the ring is a child of the bot). */
    timeUpdate(t: number): void {
        for (const node of this.getNodeModels()) {
            node.timeUpdate(t);
        }
    }
}
