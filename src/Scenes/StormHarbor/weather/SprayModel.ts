import {AParticle3D, ASerializable, ATexture, Color, V3, Vec3} from "../../../anigraph";
import {AInstancedParticleSystemModel3D} from "../../../anigraph/effects";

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

    emit(position: Vec3, baseVelocity: Vec3, spread: number, count: number, lifetime: number, size: number) {
    }

    step(dt: number) {
    }
}
