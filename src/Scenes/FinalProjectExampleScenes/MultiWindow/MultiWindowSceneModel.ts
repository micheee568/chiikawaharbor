import {
    ACameraModel3D,
    AMeshModel3D,
    AppState,
    AssetManager,
    Color,
    NodeTransform3D,
    V2,
    V3,
    Vec2,
    VertexArray3D,
} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {
    ExampleBotModel,
    ExampleCharacterMaterial,
    ExamplePlayerModel,
    ExampleTerrainModel,
    WalkingSceneModel,
} from "../common";

/** Where the bots stand (x, y); their heights come from the terrain. */
const BOT_SPOTS = [V2(4, 3), V2(-5, 2), V2(2, -6), V2(-3, -4), V2(7, -2), V2(-8, 8), V2(9, 7)];

/**
 * # MultiWindow: the scene model
 *
 * One scene model shown in **two render windows** (see `index.ts`): the main window, where you walk the player, and a
 * map window that looks down at the player from above. Each window has its own controller and its own views, but
 * they all listen to this one model, so anything that changes here shows up in both.
 *
 * Besides the main model graph (terrain, player, bots), it has:
 * - a second camera, `mapCamera`, registered under {@link MAP_CAMERA_KEY}; the map window's controller asks for it;
 * - a second model graph, {@link MAP_ONLY_GRAPH}, holding a "you are here" marker. Only the map window registers that
 *   graph, so the marker is never drawn in the main window.
 */
export class MultiWindowSceneModel extends ASceneModel3D implements WalkingSceneModel {
    /** The key the map window's camera is registered under (`MapWindowController.getCameraKey` returns it). */
    static MAP_CAMERA_KEY = "MAP_CAMERA";
    /** A model graph that only the map window shows. */
    static MAP_ONLY_GRAPH = "MAP_ONLY";

    terrain!: ExampleTerrainModel;
    player!: ExamplePlayerModel;
    bots: ExampleBotModel[] = [];
    mapCamera!: ACameraModel3D;
    /** A flat white square above the player, in the map-only graph. */
    marker!: AMeshModel3D;

    initAppState(appState: AppState): void {
        // No controls of its own (the Walk mode and the InteractionMode menu are added by the controller).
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
        // The main window's camera. The Walk mode puts it behind the player when it starts.
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(-8, -8, 7), V3(0, 0, 1), V3(0, 0, 1)));

        // The map window's camera. A Three.js window draws through its camera's view in the main graph, so the camera
        // must be added to the main graph (`addNode`) as well as registered under its key (`setCameraModel`).
        // It stays put: straight above the middle of the 30×30 terrain, looking down with north (+y) up, high enough
        // that its 45° field of view takes in the whole terrain (it sees 2·40·tan(22.5°) ≈ 33 units across).
        this.mapCamera = ACameraModel3D.CreatePerspectiveFOV(Math.PI / 4, 1.0);
        this.mapCamera.setPose(NodeTransform3D.LookAt(V3(0, 0, 40), V3(0, 0, 0), V3(0, 1, 0)));
        this.addNode(this.mapCamera);
        this.setCameraModel(MultiWindowSceneModel.MAP_CAMERA_KEY, this.mapCamera);
    }

    initScene(): void {
        this.addViewLight();
        this.addPointLight(new NodeTransform3D(V3(10, 5, 30)), Color.FromRGBA(1, 0.95, 0.85, 1), 1, 0, 0);

        this.terrain = ExampleTerrainModel.Create(AssetManager.getTexture("grass"), 30, 30, 60);
        this.addNode(this.terrain);
        this.terrain.setHeightsFromSinusoid(1, 0.08);

        this.player = ExamplePlayerModel.Create(AssetManager.getTexture("tank"), 0.6);
        this.addNode(this.player);
        this.player.setHeading(Math.PI / 2);

        BOT_SPOTS.forEach((xy, i) => {
            const bot = ExampleBotModel.Create(AssetManager.getTexture(`catface${i % 6}`), 0.6);
            bot.placeAt(V3(xy.x, xy.y, 0));
            this.addNode(bot);
            this.bots.push(bot);
        });
        this.standOnTerrain(this.player);
        this.bots.forEach(bot => this.standOnTerrain(bot));

        // The map-only graph and its marker: a flat square 1.6 units wide, floating above the player.
        const mapOnly = this.createModelGraph(MultiWindowSceneModel.MAP_ONLY_GRAPH);
        this.marker = new AMeshModel3D();
        this.marker.setVerts(VertexArray3D.Box3D(V3(-0.8, -0.8, 0), V3(0.8, 0.8, 0.05)));
        this.marker.setMaterial(ExampleCharacterMaterial.Create(undefined));
        mapOnly.addChild(this.marker);
        // Lights only light the graph they are in, and the Blinn-Phong shader draws everything red when there are no
        // lights. So the map-only graph gets its own light, high above the middle of the terrain.
        this.addPointLightToModelGraph(mapOnly, new NodeTransform3D(V3(0, 0, 100)), Color.White(), 1, 0, 0);

        this.updateMap();
    }

    /** Sets a character's height to the terrain height under it (nearest vertex). */
    standOnTerrain(character: ExamplePlayerModel | ExampleBotModel) {
        const p = character.transform.getPosition();
        character.prsa.position = V3(p.x, p.y, this.terrain.getTerrainHeightAtPoint(V2(p.x, p.y)));
    }

    /** Called by the Walk mode (main window) while movement keys are held. */
    walkPlayer(forward: number, turn: number, dt: number): void {
        this.player.walk(forward, turn, dt);
        const p: Vec2 = this.player.groundPosition;
        const hw = this.terrain.width / 2, hh = this.terrain.height / 2;
        this.player.setGroundPosition(V2(Math.max(-hw, Math.min(hw, p.x)), Math.max(-hh, Math.min(hh, p.y))));
        this.standOnTerrain(this.player);
    }

    /** Puts the "you are here" marker just above the player. (The map camera doesn't move.) */
    updateMap() {
        const p = this.player.transform.getPosition();
        this.marker.prsa.position = V3(p.x, p.y, p.z + 2);
    }

    timeUpdate(t: number): void {
        this.updateMap();
    }
}
