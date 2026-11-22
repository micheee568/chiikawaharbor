import {AParticle3D, ASerializable, ATexture, Color, V3, Vec3} from "../../../../anigraph";
import {AInstancedParticleSystemModel3D} from "../../../../anigraph/effects";

/** One particle in an {@link ExampleParticleStreamModel}: the base particle (position, size, visible) plus a color. */
export class StreamParticle extends AParticle3D {
    /** Its color; `color.a` is its opacity. */
    color: Color = Color.White();
}

/**
 * # A stream of particles along a line
 *
 * An **instanced** particle system: every particle is a copy of one small square ("quad"), and the whole system is
 * drawn in a single draw call. The model keeps the particles; its view ({@link ExampleParticleStreamView}) writes each
 * particle's transform and color into the instanced graphic.
 *
 * How the particles move: particles start one at a time, evenly spaced in time, at `start`. Each travels along
 * `direction` at `speed`, changing from `startColor` to `endColor` and fading out. After `lifetime` seconds it goes
 * back to `start` and travels again. Everything is computed from the time `t`:
 *
 *     age      = (t - i * lifetime / n) mod lifetime     (particle i of n; hidden until its first start)
 *     position = start + direction * speed * age
 *     color    = mix(startColor, endColor, age / lifetime), with opacity 1 - age / lifetime
 *
 * Nothing is simulated: there is no velocity being integrated and nothing reacts to anything else.
 *
 * Call `await ExampleParticleStreamModel.LoadShaderModel()` (the engine's "instancedparticle" shader) in
 * `PreloadAssets`, then create one with {@link Create}.
 */
@ASerializable("fpexamples.common.ExampleParticleStreamModel")
export class ExampleParticleStreamModel extends AInstancedParticleSystemModel3D<StreamParticle> {
    /** Where particles start, in the system's own coordinates. */
    start: Vec3 = V3(0, 0, 0);
    /** The unit direction they travel in. */
    direction: Vec3 = V3(1, 0, 0);
    /** Speed, in world units per second. */
    speed: number = 1.5;
    /** Seconds from a particle's start until it goes back to `start`. */
    lifetime: number = 4;
    /** The size of each quad, in world units. */
    size: number = 0.3;
    /** Color at the start of the line. */
    startColor: Color = Color.FromString("#ffcc44");
    /** Color at the end of the line. */
    endColor: Color = Color.FromString("#ff3366");

    /**
     * Creates a stream of `nParticles` particles with an optional particle texture (e.g. a soft round dot). The
     * material is transparent and doesn't write depth, so the see-through parts of a quad don't hide what's behind it.
     */
    static Create(nParticles: number = 12, texture?: ATexture): ExampleParticleStreamModel {
        const stream = new ExampleParticleStreamModel(nParticles);
        const mat = ExampleParticleStreamModel.CreateMaterial(texture);
        stream.setMaterial(mat);
        // Read each particle's opacity from its instance matrix (the view packs it there).
        stream.useOpacity = true;
        mat.setValue("transparent", true);
        return stream;
    }

    /** Called from the base constructor: creates the particles, hidden until they start. */
    initParticles(nParticles: number) {
        for (let i = 0; i < nParticles; i++) {
            const p = new StreamParticle();
            p.visible = false;
            this.addParticle(p);
        }
    }

    /** Places every particle for time `t` (see the class docs). */
    timeUpdate(t: number, ...args: any[]) {
        const n = this.particles.length;
        const lifetime = Math.max(this.lifetime, 0.01);
        for (let i = 0; i < n; i++) {
            const p = this.particles[i];
            // Particle i first starts at this time; the particles start one at a time, evenly spaced.
            const firstStart = i * lifetime / n;
            p.visible = t >= firstStart;
            if (!p.visible) continue;
            const age = (t - firstStart) % lifetime;
            const f = age / lifetime; // 0 at the start of the line, 1 at the end
            p.position = this.start.plus(this.direction.times(this.speed * age));
            p.size = this.size;
            const a = this.startColor, b = this.endColor;
            p.color = Color.FromRGBA(a.r + (b.r - a.r) * f, a.g + (b.g - a.g) * f, a.b + (b.b - a.b) * f, 1 - f);
        }
        // The base class signals that particles changed, which makes the view redraw them.
        super.timeUpdate(t, ...args);
    }
}
