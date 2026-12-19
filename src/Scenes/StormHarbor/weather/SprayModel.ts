import {AParticle3D, ASerializable, ATexture, Color, SeededRandom, V3, Vec3} from "../../../anigraph";
import {AInstancedParticleSystemModel3D} from "../../../anigraph/effects";
import {WaveSet} from "../waves/WaveSet";

export class SprayParticle extends AParticle3D {
    velocity: Vec3 = V3(0, 0, 0);
    age: number = 0;
    lifetime: number = 1;
    startSize: number = 0.1;
    endSize: number = 0.3;
    color: Color = Color.White();
}

@ASerializable("SprayModel")
export class SprayModel extends AInstancedParticleSystemModel3D<SprayParticle> {
    static MAX_PARTICLES = 1500;

    cameraRight: Vec3 = V3(1, 0, 0);
    cameraUp: Vec3 = V3(0, 0, 1);
    nextIndex: number = 0;
    gravity: number = 9.8;
    drag: number = 0.8;
    baseColor: Color = Color.FromRGBA(0.92, 0.95, 1.0, 0.8);
    random = new SeededRandom(5620);

    static Create(texture?: ATexture): SprayModel {
        const spray = new SprayModel(SprayModel.MAX_PARTICLES);
        const mat = SprayModel.CreateMaterial(texture);
        spray.setMaterial(mat);
        spray.useOpacity = true;
        mat.setValue("transparent", true);
        mat.depthWrite = false;
        return spray;
    }

    initParticles(nParticles: number) {
        for (let i = 0; i < nParticles; i++) {
            const p = new SprayParticle();
            p.visible = false;
            this.addParticle(p);
        }
    }

    emit(position: Vec3, baseVelocity: Vec3, spread: number, count: number, lifetime: number, size: number,
         speed: number = 1) {
        const rng = this.random;
        for (let k = 0; k < count; k++) {
            const p = this.particles[this.nextIndex];
            this.nextIndex = (this.nextIndex + 1) % this.particles.length;
            const cosTheta = 1 - rng.rand() * (1 - Math.cos(spread));
            const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
            const phi = 2 * Math.PI * rng.rand();
            const direction = V3(sinTheta * Math.cos(phi), sinTheta * Math.sin(phi), cosTheta);
            p.position = position.clone();
            p.velocity = baseVelocity.plus(direction.times(speed * (0.6 + 0.4 * rng.rand())));
            p.age = 0;
            p.lifetime = lifetime;
            p.startSize = size;
            p.endSize = 2.5 * size;
            p.size = size;
            p.color = this.baseColor.clone();
            p.visible = true;
        }
    }

    step(dt: number, waves: WaveSet, t: number) {
        const dragFactor = Math.exp(-this.drag * dt);
        for (const p of this.particles) {
            if (!p.visible) {
                continue;
            }
            p.age += dt;
            p.velocity = V3(p.velocity.x, p.velocity.y, p.velocity.z - this.gravity * dt).times(dragFactor);
            p.position = p.position.plus(p.velocity.times(dt));
            if (p.age > p.lifetime || p.position.z < waves.heightAt(p.position.x, p.position.y, t) - 0.2) {
                p.visible = false;
                continue;
            }
            const f = p.age / p.lifetime;
            p.size = p.startSize + (p.endSize - p.startSize) * f;
            p.color = Color.FromRGBA(this.baseColor.r, this.baseColor.g, this.baseColor.b, this.baseColor.a * (1 - f * f));
        }
    }
}
