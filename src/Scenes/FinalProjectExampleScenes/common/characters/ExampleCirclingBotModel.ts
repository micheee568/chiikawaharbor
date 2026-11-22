import {ASerializable, ATexture, Quaternion, V3, VertexArray3D} from "../../../../anigraph";
import {ExampleBotModel} from "./ExampleBotModel";
import {ExampleCharacterMaterial} from "./ExampleCharacterMaterial";

/**
 * A bot that walks around a circle centered at its parent's origin on a fixed schedule (its angle grows with time),
 * facing the way it walks. It has its own `@ASerializable` name, so it needs its own model→view spec (usually
 * `ExampleBotView`).
 */
@ASerializable("fpexamples.common.ExampleCirclingBotModel")
export class ExampleCirclingBotModel extends ExampleBotModel {
    /** Edge length of the box, in world units (the map tile uses it too). */
    size: number = 1;
    /** Radius of the circle, in world units. */
    circleRadius: number = 4;
    /** Laps per second (negative goes clockwise). */
    lapsPerSecond: number = 0.05;
    /** Starting angle, in radians. */
    startAngle: number = 0;

    static CreateCircling(texture: ATexture | undefined, size: number, circleRadius: number, lapsPerSecond: number, startAngle: number = 0) {
        const bot = new ExampleCirclingBotModel();
        bot.setVerts(VertexArray3D.Box3D(V3(-0.5, -0.5, 0).times(size), V3(0.5, 0.5, 1).times(size)));
        bot.setMaterial(ExampleCharacterMaterial.Create(texture));
        bot.size = size;
        bot.circleRadius = circleRadius;
        bot.lapsPerSecond = lapsPerSecond;
        bot.startAngle = startAngle;
        return bot;
    }

    timeUpdate(t: number, ...args: any[]) {
        super.timeUpdate(t, ...args);
        const angle = this.startAngle + 2 * Math.PI * this.lapsPerSecond * t;
        this.prsa.position = V3(Math.cos(angle), Math.sin(angle), 0).times(this.circleRadius);
        this.prsa.rotation = Quaternion.RotationZ(angle + Math.PI / 2);
    }
}
