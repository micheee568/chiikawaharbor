import {AppState, AssetManager, BezierTween, GetAppState, NodeTransform3D, V3, Vec3} from "../../../anigraph";
import {AudioManager} from "../../../anigraph/audio/AAudioManager";
import {ASceneModel3D} from "../../../anigraph/starter/Scene3D/ASceneModel3D";
import {ExampleCharacterMaterial, ExampleTerrainModel} from "../common";
import {SpinningBotModel} from "./nodes";

/** Names of this scene's control-panel entries. */
const Controls = {
    Tween: "Tween",
    SlideDuration: "SlideDuration",
    PlaySounds: "PlaySounds",
};

/**
 * Easing curves for the slide, as `BezierTween(x1, y1, x2, y2)` (like CSS `cubic-bezier`). The curve goes from (0, 0)
 * to (1, 1); x is the time and y the progress. The control points' x must be in [0, 1], but y can go outside it, which
 * is how "Overshoot" goes past the end and comes back.
 */
const TWEENS: { [name: string]: BezierTween } = {
    Linear: BezierTween.Linear,
    EaseInOut: new BezierTween(0.42, 0, 0.58, 1),
    EaseOut: new BezierTween(0, 0, 0.58, 1),
    Overshoot: new BezierTween(0.34, 1.56, 0.64, 1),
};

/** The name the pop sound is loaded under. */
const POP_SOUND = "pop";
/** The handle of the scene's slide action. */
const SLIDE_HANDLE = "slide";

/**
 * # TimedActionsAndSound: the scene model
 *
 * Three bots in a row. Two kinds of timed action:
 * - **node timed actions**: clicking a bot calls its `spin()` (see `nodes/SpinningBotModel.ts`);
 * - **a scene timed action**: {@link slide} moves every bot to the next spot in the row (the last one wraps around
 *   to the first), along the easing curve picked in the control panel.
 *
 * Both play a sound when they start. The scene model plays sounds, because it is where the events happen; the
 * controller only forwards clicks and keys.
 */
export class TimedActionsAndSoundSceneModel extends ASceneModel3D {
    bots: SpinningBotModel[] = [];
    /** The spots in the row. Bot i is at spot (i + shift) mod 3. */
    spots: Vec3[] = [V3(-3, 0, 0), V3(0, 0, 0), V3(3, 0, 0)];
    shift: number = 0;

    initAppState(appState: AppState): void {
        appState.setSelectionControl(Controls.Tween, "EaseInOut", Object.keys(TWEENS));
        appState.addSliderIfMissing(Controls.SlideDuration, 1.2, 0.2, 4, 0.01);
        appState.addCheckboxControl(Controls.PlaySounds, true);
    }

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();
        await ExampleTerrainModel.LoadShaderModel();
        await ExampleCharacterMaterial.LoadShaderModel();
        await AssetManager.loadTexture("./images/terrain/soil1.jpeg", "ground");
        await AssetManager.loadTexture("./images/catfaces/catface03.jpeg", "botFace");
        await AssetManager.loadTexture("./images/catfaces/catface01.jpeg", "otherBotFace");
        // Sounds are files in public/, loaded by name. A sound that fails to load shouldn't stop the scene, so we
        // catch the error (it is also printed in the console).
        try {
            await AudioManager.LoadSound(POP_SOUND, "./sounds/Pop1.wav");
        } catch (e) {
            console.warn("Couldn't load the pop sound", e);
        }
    }

    initCamera(): void {
        this.initPerspectiveCameraFOV(Math.PI / 3, 1.0);
        this.camera.setPose(NodeTransform3D.LookAt(V3(0, -9, 4), V3(0, 0, 0.8), V3(0, 0, 1)));
    }

    initScene(): void {
        this.addViewLight();
        this.addNode(ExampleTerrainModel.Create(AssetManager.getTexture("ground"), 14, 14, 1));
        const faces = ["botFace", "otherBotFace", "botFace"];
        faces.forEach((face, i) => {
            const bot = SpinningBotModel.CreateSpinning(AssetManager.getTexture(face), 1.2);
            this.bots.push(bot);
            this.addNode(bot);
            bot.placeAt(this.spots[i]);
        });
    }

    /** Plays the pop sound if PlaySounds is on and the sound loaded. */
    playPop() {
        if (GetAppState().getState(Controls.PlaySounds) && AudioManager.getSound(POP_SOUND)) {
            AudioManager.playSound(POP_SOUND);
        }
    }

    /** Spins `node` if it is one of the bots (the controller calls this with the node under a click). */
    spinIfBot(node: any) {
        const bot = this.bots.find(b => b === node);
        if (bot && bot.spin()) {
            this.playPop();
        }
    }

    /**
     * Slides every bot to the next spot, over SlideDuration seconds along the selected easing curve. While a slide is
     * running, another one doesn't start (the action's handle is still in use).
     */
    slide() {
        const from = this.bots.map(bot => bot.prsa.position.clone());
        const newShift = (this.shift + 1) % this.spots.length;
        const to = this.bots.map((_, i) => this.spots[(i + newShift) % this.spots.length]);
        const tween = TWEENS[GetAppState().getState(Controls.Tween)] ?? TWEENS.Linear;
        const started = this.addTimedAction(
            // Each frame: put each bot at the point a fraction p of the way from its start to its end. The bot that
            // wraps around to the first spot also swings back (+y) by sin(πp), so it goes around the others instead
            // of through them.
            (p: number) => {
                this.bots.forEach((bot, i) => {
                    const wraps = to[i].x < from[i].x;
                    const detour = wraps ? V3(0, 2 * Math.sin(Math.PI * p), 0) : V3();
                    bot.placeAt(from[i].times(1 - p).plus(to[i].times(p)).plus(detour));
                });
            },
            GetAppState().getState(Controls.SlideDuration),
            // At the end, record the new arrangement and pop.
            () => {
                this.shift = newShift;
                this.playPop();
            },
            tween,
            SLIDE_HANDLE,
        );
        if (started !== undefined) {
            this.playPop();
        }
    }

    /** Steps the nodes. (Timed actions run on the clock by themselves; nothing here drives them.) */
    timeUpdate(t: number): void {
        for (const node of this.getNodeModels()) {
            node.timeUpdate(t);
        }
    }
}
