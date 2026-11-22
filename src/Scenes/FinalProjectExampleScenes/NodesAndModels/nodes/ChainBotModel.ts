import {ASerializable, ATexture, Quaternion, V3, VertexArray3D} from "../../../../anigraph";
import {ExampleBotModel, ExampleCharacterMaterial} from "../../common";

/**
 * # A bot that circles its parent
 *
 * A link in a chain of bots, each the **child** of the one before. Each link circles its parent on a fixed schedule
 * (its angle grows with time). Because a child's transform is relative to its parent, a link's motion adds to the
 * motions of all the links above it: the last link traces a complicated path, though each link only does something
 * simple.
 *
 * It is a subclass of the shared `ExampleBotModel` with its own `@ASerializable` name. A model class with its own
 * name needs its own entry in the controller's model→view specs, even though it reuses `ExampleBotView` (see
 * `NodesAndModelsSceneController.initModelViewSpecs`).
 */
@ASerializable("fpexamples.nodesandmodels.ChainBotModel")
export class ChainBotModel extends ExampleBotModel {
    /** Distance from the parent's origin, in the parent's units. */
    orbitRadius: number = 1;
    /** Revolutions per second (negative goes clockwise). */
    orbitSpeed: number = 0.2;

    /** Creates a link with a texture, size and orbit. */
    static CreateLink(texture: ATexture | undefined, size: number, orbitRadius: number, orbitSpeed: number) {
        const bot = new ChainBotModel();
        bot.setVerts(VertexArray3D.Box3D(V3(-0.5, -0.5, 0).times(size), V3(0.5, 0.5, 1).times(size)));
        bot.setMaterial(ExampleCharacterMaterial.Create(texture));
        bot.orbitRadius = orbitRadius;
        bot.orbitSpeed = orbitSpeed;
        return bot;
    }

    /**
     * Places the link for time `t`, in its **parent's** coordinates: on a circle around the parent's origin, turned
     * to face along the circle.
     */
    timeUpdate(t: number, ...args: any[]) {
        super.timeUpdate(t, ...args);
        const angle = 2 * Math.PI * this.orbitSpeed * t;
        this.prsa.position = V3(Math.cos(angle), Math.sin(angle), 0).times(this.orbitRadius);
        this.prsa.rotation = Quaternion.RotationZ(angle);
    }
}
