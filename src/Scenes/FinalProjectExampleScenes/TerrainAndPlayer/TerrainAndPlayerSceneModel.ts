import {AppState, AssetManager, Color, GetAppState, NodeTransform3D, V2, V3, Vec2} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {
    ExampleBotModel,
    ExampleCharacterMaterial,
    ExamplePlayerModel,
    ExampleTerrainModel,
    WalkingSceneModel,
} from "../common";

/** Names of this scene's control-panel entries. */
const Controls = {
    Amplitude: "Amplitude",
    Frequency: "Frequency",
};

/** Where the bots stand (x, y); their heights come from the terrain. */
const BOT_SPOTS = [V2(4, 3), V2(-5, 2), V2(2, -6), V2(-3, -4), V2(7, -2)];

/**
 * # Terrain and player: the scene model
 *
 * A terrain whose heights are a sinusoid (a grid of hills and dips), a player you steer with the keyboard, and a few
 * bots standing on the ground. Standing on the ground involves two nodes (a character and the terrain), so it is the scene model's
 * job: {@link standOnTerrain} sets a character's height to the terrain height under it.
 *
 * The terrain's height lookup is **nearest-neighbor** (see `ExampleTerrainModel.getTerrainHeightAtPoint`): a
 * character takes the height of the closest terrain vertex. Walk the player across a slope and watch it move up and
 * down in steps, sinking into the ground or floating a little between vertices.
 *
 * This scene model implements `WalkingSceneModel` (a `player` and `walkPlayer`), so the shared Walk mode can drive it.
 */
export class TerrainAndPlayerSceneModel extends ASceneModel3D implements WalkingSceneModel {
    terrain!: ExampleTerrainModel;
    player!: ExamplePlayerModel;
    bots: ExampleBotModel[] = [];

    initAppState(appState: AppState): void {
        // Height of the hills, in world units.
        appState.addSliderIfMissing(Controls.Amplitude, 1, 0, 3, 0.01);
        // Hills per world unit, along x and y.
        appState.addSliderIfMissing(Controls.Frequency, 0.08, 0.01, 0.4, 0.001);
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        await AssetManager.loadTexture("./images/terrain/grassback.jpeg", "grass");
        await AssetManager.loadTexture("./images/tanktexburngreen.jpeg", "tank");
        for (let i = 0; i < 6; i++) {
            await AssetManager.loadTexture(`./images/catfaces/catface0${i + 1}.jpeg`, `catface${i}`);
        }
    }

    initCamera(): void {
        // The Walk mode puts the camera behind the player when it starts; this pose is for the Debug mode.
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(-8, -8, 7), V3(0, 0, 1), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        // A "sun": a light high above, so slopes facing it are brighter than slopes facing away.
        this.addPointLight(new NodeTransform3D(V3(10, 5, 30)), Color.FromRGBA(1, 0.95, 0.85, 1), 1, 0, 0);

        // A 30 x 30 terrain with 60 x 60 quads (vertices half a unit apart). Its heights are set from the sliders.
        this.terrain = ExampleTerrainModel.Create(AssetManager.getTexture("grass"), 30, 30, 60);
        this.addNode(this.terrain);
        this.rebuildTerrain();

        this.player = ExamplePlayerModel.Create(AssetManager.getTexture("tank"), 0.6);
        this.addNode(this.player);
        this.player.setHeading(Math.PI / 2);

        BOT_SPOTS.forEach((xy, i) => {
            const bot = ExampleBotModel.Create(AssetManager.getTexture(`catface${i}`), 0.6);
            bot.placeAt(V3(xy.x, xy.y, 0));
            this.addNode(bot);
            this.bots.push(bot);
        });
        this.standEveryoneOnTerrain();

        // Rebuild the terrain when a terrain control changes. `subscribeToAppState` keeps the listener with this
        // scene model.
        for (const name of [Controls.Amplitude, Controls.Frequency]) {
            this.subscribeToAppState(name, () => {
                this.rebuildTerrain();
                this.standEveryoneOnTerrain();
            });
        }
    }

    /** Sets the terrain's heights from the Amplitude and Frequency sliders. */
    rebuildTerrain() {
        const appState = GetAppState();
        this.terrain.setHeightsFromSinusoid(appState.getState(Controls.Amplitude), appState.getState(Controls.Frequency));
    }

    /** Sets a character's height to the terrain height under it (nearest vertex). */
    standOnTerrain(character: ExamplePlayerModel | ExampleBotModel) {
        const p = character.transform.getPosition();
        const z = this.terrain.getTerrainHeightAtPoint(V2(p.x, p.y));
        character.prsa.position = V3(p.x, p.y, z);
    }

    standEveryoneOnTerrain() {
        this.standOnTerrain(this.player);
        for (const bot of this.bots) {
            this.standOnTerrain(bot);
        }
    }

    /**
     * Called by the Walk mode while movement keys are held: the player turns and moves (its own behavior), then the
     * scene keeps it on the terrain (an interaction between two nodes).
     */
    walkPlayer(forward: number, turn: number, dt: number): void {
        this.player.walk(forward, turn, dt);
        // Keep the player on the terrain: clamp x and y to the terrain's edges, then set the height.
        const p: Vec2 = this.player.groundPosition;
        const hw = this.terrain.width / 2, hh = this.terrain.height / 2;
        this.player.setGroundPosition(V2(Math.max(-hw, Math.min(hw, p.x)), Math.max(-hh, Math.min(hh, p.y))));
        this.standOnTerrain(this.player);
    }

    /** Nothing moves on its own in this scene; the player moves only when the Walk mode calls `walkPlayer`. */
    timeUpdate(t: number): void {
    }
}
