import {ASerializable, ATexture, Quaternion, V3, VertexArray3D} from "../../../../anigraph";
import {ExampleBotModel, ExampleCharacterMaterial} from "../../common";

/**
 * A bot that walks back and forth along the x axis on a fixed schedule: its position is a sine of the time, and it
 * turns to face the way it is going. The scene's second camera can aim at it.
 * It has its own `@ASerializable` name, so it needs its own model→view spec (it reuses `ExampleBotView`).
 */
@ASerializable("fpexamples.rendertotexture.PacingBotModel")
export class PacingBotModel extends ExampleBotModel {
    /** How far it walks from the middle, in world units. */
    range: number = 3;
    /** Seconds for one trip there and back. */
    period: number = 8;

    static CreatePacing(texture: ATexture | undefined, size: number) {
        const bot = new PacingBotModel();
        bot.setVerts(VertexArray3D.Box3D(V3(-0.5, -0.5, 0).times(size), V3(0.5, 0.5, 1).times(size)));
        bot.setMaterial(ExampleCharacterMaterial.Create(texture));
        return bot;
    }

    timeUpdate(t: number, ...args: any[]) {
        super.timeUpdate(t, ...args);
        const phase = 2 * Math.PI * t / this.period;
        this.prsa.position = V3(this.range * Math.sin(phase), this.prsa.position.y, 0);
        // The velocity's sign is the sign of cos(phase): face +x while it's positive, −x otherwise.
        this.prsa.rotation = Quaternion.RotationZ(Math.cos(phase) >= 0 ? 0 : Math.PI);
    }
}
