import {ANodeModel3D, AObjectState, ASerializable, ATexture, Quaternion, V2, V3, Vec2, Vec3} from "../../../../anigraph";
import {ExampleCharacterMaterial} from "./ExampleCharacterMaterial";

/**
 * # A player character that walks where you steer it
 *
 * A box with a small "hat" toward its front, so you can see which way it faces. It moves only when told to:
 * {@link walk} turns it and moves it forward by amounts proportional to the time step (the example scenes call it
 * from an interaction mode while keys are held). It knows nothing about the ground: the scene model sets its height
 * afterward (see `TerrainAndPlayer`), because standing on terrain involves two nodes, the player and the terrain.
 *
 * - `heading`: the direction it faces, as an angle in radians about the z (up) axis; 0 faces +x.
 * - `size`: its edge length. The view builds the geometry from it.
 *
 * Call `await ExampleCharacterMaterial.LoadShaderModel()` in `PreloadAssets` before creating one.
 */
@ASerializable("fpexamples.common.ExamplePlayerModel")
export class ExamplePlayerModel extends ANodeModel3D {
    /** Edge length of the body, in world units. An `@AObjectState`, so changing it redraws the view. */
    @AObjectState size!: number;
    /** Direction the player faces, in radians about +z (0 faces +x). Set it with {@link setHeading}. */
    heading: number = 0;
    /** Walking speed, in world units per second. */
    walkSpeed: number = 3;
    /** Turning speed, in radians per second. */
    turnSpeed: number = 2.5;

    constructor(size: number = 0.6) {
        super();
        // @AObjectState fields can't have initializers; set them in the constructor.
        this.size = size;
    }

    /**
     * Creates a player.
     * @param texture its color texture
     * @param size edge length of its body, in world units
     */
    static Create(texture?: ATexture, size: number = 0.6): ExamplePlayerModel {
        const player = new ExamplePlayerModel(size);
        player.setMaterial(ExampleCharacterMaterial.Create(texture));
        return player;
    }

    /** The unit vector the player faces, in the ground (xy) plane. */
    get forward(): Vec3 {
        return V3(Math.cos(this.heading), Math.sin(this.heading), 0);
    }

    /** Sets the heading and rotates the player to match. */
    setHeading(radians: number) {
        this.heading = radians;
        this.prsa.rotation = Quaternion.RotationZ(radians);
    }

    /**
     * Turns and moves the player in the ground plane. Its height doesn't change.
     * @param forwardAmount -1 (backward) to 1 (forward)
     * @param turnAmount -1 (turn right) to 1 (turn left)
     * @param dt the time step, in seconds
     */
    walk(forwardAmount: number, turnAmount: number, dt: number) {
        if (turnAmount !== 0) {
            this.setHeading(this.heading + turnAmount * this.turnSpeed * dt);
        }
        if (forwardAmount !== 0) {
            const step = this.forward.times(forwardAmount * this.walkSpeed * dt);
            const p = this.prsa.position;
            this.prsa.position = V3(p.x + step.x, p.y + step.y, p.z);
        }
    }

    /** The player's position in the ground plane. */
    get groundPosition(): Vec2 {
        const p = this.prsa.position;
        return V2(p.x, p.y);
    }

    /** Puts the player's feet at height `z`, keeping its x and y. */
    setHeight(z: number) {
        const p = this.prsa.position;
        if (p.z !== z) {
            this.prsa.position = V3(p.x, p.y, z);
        }
    }

    /** Moves the player to ground point `xy` (keeping its height; the caller sets the height after). */
    setGroundPosition(xy: Vec2) {
        const p = this.prsa.position;
        this.prsa.position = V3(xy.x, xy.y, p.z);
    }
}
