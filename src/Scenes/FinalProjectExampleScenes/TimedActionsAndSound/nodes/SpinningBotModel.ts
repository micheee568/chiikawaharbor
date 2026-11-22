import {ASerializable, ATexture, BezierTween, Quaternion, V3, VertexArray3D} from "../../../../anigraph";
import {ExampleBotModel, ExampleCharacterMaterial} from "../../common";

/**
 * A bot that can spin once around its vertical axis, as a **node timed action**: an animation that runs on the
 * scene's clock for a fixed time, calling a function with its progress (0 to 1) on every frame.
 * It has its own `@ASerializable` name, so it needs its own model→view spec (it reuses `ExampleBotView`).
 */
@ASerializable("fpexamples.timedactions.SpinningBotModel")
export class SpinningBotModel extends ExampleBotModel {
    /** The handle of the spin action. While an action with this handle is running, another one won't start. */
    static SPIN_HANDLE = "spin";

    static CreateSpinning(texture: ATexture | undefined, size: number) {
        const bot = new SpinningBotModel();
        bot.setVerts(VertexArray3D.Box3D(V3(-0.5, -0.5, 0).times(size), V3(0.5, 0.5, 1).times(size)));
        bot.setMaterial(ExampleCharacterMaterial.Create(texture));
        return bot;
    }

    /**
     * Spins the bot one full turn in `duration` seconds, easing in and out. Returns false (and does nothing) if it is
     * already spinning.
     */
    spin(duration: number = 1): boolean {
        // `addTimedAction(callback, duration, actionOverCallback, tween, handle)`. The node must already be in the
        // scene: timed actions run on the scene's clock.
        const handle = this.addTimedAction(
            // Called every frame with the progress p, from 0 to 1 (reshaped by the tween).
            (p: number) => {
                this.prsa.rotation = Quaternion.RotationZ(2 * Math.PI * p);
            },
            duration,
            // Called once at the end, after a last call with p = 1.
            () => {
                this.prsa.rotation = Quaternion.RotationZ(0);
            },
            // An ease-in-out curve: slow at the start and end, fast in the middle.
            new BezierTween(0.42, 0, 0.58, 1),
            SpinningBotModel.SPIN_HANDLE,
        );
        return handle !== undefined;
    }
}
