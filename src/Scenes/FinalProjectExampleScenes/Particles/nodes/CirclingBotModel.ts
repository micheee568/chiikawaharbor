import {ASerializable, ATexture, Quaternion, V3, VertexArray3D} from "../../../../anigraph";
import {ExampleBotModel, ExampleCharacterMaterial} from "../../common";

/**
 * A bot that walks around a circle on a fixed schedule (its angle grows with time). The scene attaches a ring of
 * orbiting spheres to it as a child, to show that a particle system attached to a node moves with it.
 * It has its own `@ASerializable` name, so it needs its own model→view spec (it reuses `ExampleBotView`).
 */
@ASerializable("fpexamples.particles.CirclingBotModel")
export class CirclingBotModel extends ExampleBotModel {
    /** Radius of the circle, in world units. */
    circleRadius: number = 4;
    /** Laps per second. */
    lapsPerSecond: number = 0.05;

    static CreateCircling(texture: ATexture | undefined, size: number, circleRadius: number) {
        const bot = new CirclingBotModel();
        bot.setVerts(VertexArray3D.Box3D(V3(-0.5, -0.5, 0).times(size), V3(0.5, 0.5, 1).times(size)));
        bot.setMaterial(ExampleCharacterMaterial.Create(texture));
        bot.circleRadius = circleRadius;
        return bot;
    }

    timeUpdate(t: number, ...args: any[]) {
        super.timeUpdate(t, ...args);
        const angle = 2 * Math.PI * this.lapsPerSecond * t;
        this.prsa.position = V3(Math.cos(angle), Math.sin(angle), 0).times(this.circleRadius);
        // Face along the circle (the direction of travel).
        this.prsa.rotation = Quaternion.RotationZ(angle + Math.PI / 2);
    }
}
