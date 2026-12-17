import {AParticle3D, ASerializable, ATexture, Color, V3, Vec3} from "../../../anigraph";
import {AInstancedParticleSystemModel3D} from "../../../anigraph/effects";
import {WaveSet} from "../waves/WaveSet";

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
    onHitWater?: (position: Vec3) => void;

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
    }

    step(dt: number, waves: WaveSet, t: number, stormLevel: number) {
    }
}
