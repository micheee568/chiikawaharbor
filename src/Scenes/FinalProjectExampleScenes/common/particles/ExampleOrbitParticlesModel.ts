import {ANodeModel3D, AObject, ASerializable, AShaderModel, Color, V3, Vec3} from "../../../../anigraph";

/** The event an {@link ExampleOrbitParticlesModel} sends after moving its particles. */
const PARTICLES_UPDATED = "PARTICLES_UPDATED";

/** One sphere in an {@link ExampleOrbitParticlesModel}. */
export class OrbitSphere {
    /** Position in the particle system's own coordinates. */
    position: Vec3 = V3();
    /** Radius, in world units. */
    radius: number;
    constructor(radius: number = 0.1) {
        this.radius = radius;
    }
}

/**
 * # Spheres that orbit their parent
 *
 * A tiny particle system: a ring of spheres that circle the node's origin on a **fixed schedule**. Each sphere's
 * position is computed directly from the time `t` (an angle that grows with time), so nothing accumulates from frame
 * to frame. Attach it as a child of another node (e.g. a character) and the ring moves with that node.
 *
 * It shows a pattern for any node that changes many small things each frame: the particles are a plain array (not
 * `@AObjectState`, which would notify listeners on every single change), and after updating all of them the model
 * sends **one** event (`signalParticlesUpdated`) that its view listens for.
 *
 * Call `await ExampleOrbitParticlesModel.LoadShaderModel()` in `PreloadAssets` before creating one.
 */
@ASerializable("fpexamples.common.ExampleOrbitParticlesModel")
export class ExampleOrbitParticlesModel extends ANodeModel3D {
    static ShaderModel: AShaderModel;

    /** Loads the engine's simple "exampleparticle" shader (a flat color). */
    static async LoadShaderModel() {
        if (this.ShaderModel === undefined) {
            this.ShaderModel = await AShaderModel.CreateModel("exampleparticle");
        }
    }

    particles: OrbitSphere[] = [];
    /** Radius of the ring, in world units. */
    orbitRadius: number = 0.6;
    /** Revolutions per second. */
    orbitFrequency: number = 0.5;
    /** Height of the ring above the node's origin. */
    orbitHeight: number = 0.4;

    /**
     * @param nSpheres number of spheres in the ring
     * @param sphereRadius radius of each sphere
     * @param color their color (alpha is ignored by this shader)
     */
    constructor(nSpheres: number = 3, sphereRadius: number = 0.08, color: Color = Color.FromString("#33ff66")) {
        super();
        for (let i = 0; i < nSpheres; i++) {
            this.particles.push(new OrbitSphere(sphereRadius));
        }
        this.setMaterial(ExampleOrbitParticlesModel.ShaderModel.CreateMaterial());
        this.material.setUniform("particleColor", color);
    }

    /** Adds a listener for the event sent after the particles move (used by the view). */
    addParticlesListener(callback: (self: AObject) => void, handle?: string) {
        return this.addEventListener(PARTICLES_UPDATED, callback, handle);
    }

    signalParticlesUpdated() {
        this.signalEvent(PARTICLES_UPDATED);
    }

    /** Places every sphere for time `t`: evenly spaced around a circle that turns at `orbitFrequency`. */
    timeUpdate(t: number, ...args: any[]) {
        super.timeUpdate(t, ...args);
        const phase = 2 * Math.PI * this.orbitFrequency * t;
        const n = this.particles.length;
        for (let i = 0; i < n; i++) {
            const angle = phase + (2 * Math.PI * i) / n;
            this.particles[i].position = V3(Math.cos(angle), Math.sin(angle), 0).times(this.orbitRadius)
                .plus(V3(0, 0, this.orbitHeight));
        }
        this.signalParticlesUpdated();
    }
}
