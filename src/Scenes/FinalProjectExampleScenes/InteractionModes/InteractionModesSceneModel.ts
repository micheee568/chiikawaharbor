import {ANodeModel, AppState, AssetManager, NodeTransform3D, Quaternion, V2, V3, Vec3} from "../../../anigraph";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {
    ExampleBotModel,
    ExampleCharacterMaterial,
    ExamplePlayerModel,
    ExampleTerrainModel,
    WalkingSceneModel,
} from "../common";
import {CursorMarkerModel} from "./nodes";

/**
 * # Interaction modes: the scene model
 *
 * The modes (in the controller and `./modes`) only translate input into calls on this model: "show the cursor
 * here", "place a bot there", "start dragging this node", "walk the player". This model decides what those mean:
 * which nodes can be dragged, keeping things on the ground, and so on. That keeps input handling and scene logic
 * apart, and lets several modes share the same logic.
 */
export class InteractionModesSceneModel extends ASceneModel3D implements WalkingSceneModel {
    ground!: ExampleTerrainModel;
    player!: ExamplePlayerModel;
    cursorMarker!: CursorMarkerModel;
    bots: ExampleBotModel[] = [];
    /** The bot being dragged, if any, and the offset from the grab point to its position. */
    protected _drag?: { bot: ExampleBotModel, offset: Vec3 };
    /** The bot dragged most recently (the wheel turns it in Drag mode). */
    selectedBot?: ExampleBotModel;

    initAppState(appState: AppState): void {
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        await AssetManager.loadTexture("./images/terrain/pavement-stone-pattern-texture-preview.jpeg", "ground");
        await AssetManager.loadTexture("./images/tanktexburngreen.jpeg", "tank");
        for (let i = 0; i < 6; i++) {
            await AssetManager.loadTexture(`./images/catfaces/catface0${i + 1}.jpeg`, `catface${i}`);
        }
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -10, 7), V3(0, 0, 0), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        this.ground = ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 20, 20, 1);
        // Not pickable: picking finds the bots on it, and a click on bare ground finds nothing.
        this.ground.pickable = false;
        this.addNode(this.ground);

        this.player = ExamplePlayerModel.Create(AssetManager.getTexture("tank"), 0.6);
        this.player.setGroundPosition(V2(0, -3));
        this.player.setHeading(Math.PI / 2);
        this.addNode(this.player);

        for (const [x, y] of [[-3, 2], [0, 3], [3, 1]]) {
            this.placeBotAt(V3(x, y, 0));
        }

        this.cursorMarker = new CursorMarkerModel();
        this.addNode(this.cursorMarker);
    }

    /** True if `p` is on the ground. */
    onGround(p: Vec3 | undefined): p is Vec3 {
        return p !== undefined && this.ground.containsPoint(V2(p.x, p.y));
    }

    // ── Place mode ─────────────────────────────────────────────────────────────────────────────────────────────

    /** Shows the cursor marker at ground point `p`, or hides it if `p` is off the ground or undefined. */
    setCursorPoint(p: Vec3 | undefined) {
        this.cursorMarker.showAt(this.onGround(p) ? p : undefined);
    }

    /** Adds a bot standing at `p` (if `p` is on the ground). */
    placeBotAt(p: Vec3 | undefined) {
        if (!this.onGround(p)) return;
        const bot = ExampleBotModel.Create(AssetManager.getTexture(`catface${this.bots.length % 6}`), 0.6);
        bot.placeAt(V3(p.x, p.y, 0));
        this.addNode(bot);
        this.bots.push(bot);
    }

    // ── Drag mode ──────────────────────────────────────────────────────────────────────────────────────────────

    /**
     * Starts dragging `picked` if it is one of the bots. `grab` is the ground point under the cursor; the bot keeps its
     * offset from it, so it doesn't jump to the cursor.
     */
    beginDrag(picked: ANodeModel | undefined, grab: Vec3 | undefined) {
        const bot = this.bots.find(b => b === picked);
        if (!bot || !grab) return;
        const p = bot.transform.getPosition();
        this._drag = {bot, offset: V3(p.x - grab.x, p.y - grab.y, 0)};
        this.selectedBot = bot;
    }

    /** Moves the bot being dragged so its grab point follows ground point `p`, staying on the ground. */
    dragTo(p: Vec3) {
        if (!this._drag) return;
        const target = p.plus(this._drag.offset);
        if (this.onGround(target)) this._drag.bot.placeAt(V3(target.x, target.y, 0));
    }

    endDrag() {
        this._drag = undefined;
    }

    /** Turns the most recently dragged bot about the up axis. */
    turnSelectedBot(radians: number) {
        if (!this.selectedBot) return;
        this.selectedBot.prsa.rotation = Quaternion.RotationZ(radians).times(this.selectedBot.prsa.rotation);
    }

    // ── Walk mode ──────────────────────────────────────────────────────────────────────────────────────────────

    /** Walks the player, keeping it on the ground (which is flat here: height 0). */
    walkPlayer(forward: number, turn: number, dt: number): void {
        this.player.walk(forward, turn, dt);
        const p = this.player.groundPosition;
        const h = this.ground.width / 2;
        this.player.setGroundPosition(V2(Math.max(-h, Math.min(h, p.x)), Math.max(-h, Math.min(h, p.y))));
    }

    /** Nothing moves on its own; everything here happens in response to input. */
    timeUpdate(t: number): void {
    }
}
