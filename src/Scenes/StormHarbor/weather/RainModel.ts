import {AParticle3D, ASerializable, ATexture, Color, SeededRandom, V3, Vec3} from "../../../anigraph";
import {AInstancedParticleSystemModel3D} from "../../../anigraph/effects";
import {WaveSet} from "../waves/WaveSet";
import {WIND_DIRECTION} from "../StormHarborConstants";

export class RainParticle extends AParticle3D {
    velocity: Vec3 = V3(0, 0, 0);
    color: Color = Color.White();
    length: number = 0;
}

/**
 * drawn by {@link RainView}.
 */
@ASerializable("RainModel")
export class RainModel extends AInstancedParticleSystemModel3D<RainParticle> {
    static MAX_DROPS = 3000;

    cameraPosition: Vec3 = V3(0, 0, 0);
    spawnRadius: number = 25;
    spawnHeight: number = 18;
    activeCount: number = 0;
    rainAmount: number = 1;
    fallSpeed: number = 14;
    windSpeed: number = 2;
    onHitWater?: (position: Vec3) => void;
    // fixed seed so recorded footage is repeatable
    random = new SeededRandom(4620);

    static Create(texture?: ATexture): RainModel {
        const rain = new RainModel(RainModel.MAX_DROPS);
        const mat = RainModel.CreateMaterial(texture);
        rain.setMaterial(mat);
        rain.useOpacity = true;
        mat.setValue("transparent", true);
        return rain;
    }

    initParticles(nParticles: number) {
        for (let i = 0; i < nParticles; i++) {
            const p = new RainParticle();
            p.visible = false;
            this.addParticle(p);
        }
    }

    respawn(p: RainParticle, center: Vec3) {
        const rng = this.random;
        // sqrt makes the points uniform over the disk's area instead of bunched at the center
        const r = this.spawnRadius * Math.sqrt(rng.rand());
        const angle = 2 * Math.PI * rng.rand();
        p.position = V3(center.x + r * Math.cos(angle), center.y + r * Math.sin(angle),
            center.z + (0.3 + 0.7 * rng.rand()) * this.spawnHeight);
        p.velocity = V3(0, 0, -this.fallSpeed).plus(WIND_DIRECTION.times(this.windSpeed))
            .times(0.9 + 0.2 * rng.rand());
        p.color = Color.FromRGBA(0.7, 0.75, 0.85, 0.5);
        p.length = p.velocity.L2() * 0.04;
        p.visible = true;
    }

    step(dt: number, waves: WaveSet, t: number, stormLevel: number) {
        this.windSpeed = 2 + 10 * stormLevel;
        this.activeCount = Math.round(RainModel.MAX_DROPS * this.rainAmount * stormLevel);
        const center = this.cameraPosition;
        const maxDistance = 1.5 * this.spawnRadius;
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            if (i >= this.activeCount) {
                p.visible = false;
                continue;
            }
            if (!p.visible) {
                this.respawn(p, center);
            }
            p.position = p.position.plus(p.velocity.times(dt));
            if (p.position.z < waves.heightAt(p.position.x, p.position.y, t)) {
                this.onHitWater?.(p.position.clone());
                this.respawn(p, center);
            } else if (Math.hypot(p.position.x - center.x, p.position.y - center.y) > maxDistance) {
                this.respawn(p, center);
            }
        }
    }
}
