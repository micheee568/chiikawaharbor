import {ALabel, Color, Mat4} from "../../../anigraph";
import {AInstancedParticleSystemGraphic3D, AInstancedParticleSystemView3D} from "../../../anigraph/effects";
import {SprayModel, SprayParticle} from "./SprayModel";
import {sphericalBillboard} from "./Billboard";

@ALabel("SprayView")
export class SprayView extends AInstancedParticleSystemView3D<SprayParticle> {
    get model(): SprayModel {
        return this._model as SprayModel;
    }

    createParticlesElement(): AInstancedParticleSystemGraphic3D {
        return AInstancedParticleSystemGraphic3D.Create(this.model.particles.length, this.mainMaterial);
    }

    updateParticles() {
        for (let i = 0; i < this.model.particles.length; i++) {
            if (!this.model.particles[i].visible) {
                this.particlesElement.setMatrixAt(i, Mat4.Zeros());
            } else {
                this.particlesElement.setMatrixAndColorAt(i, this._getTransformForParticleIndex(i),
                    this._getColorForParticleIndex(i), true);
            }
        }
        this.particlesElement.setNeedsUpdate();
    }

    _getColorForParticleIndex(i: number): Color {
        return this.model.particles[i].color;
    }

    _getTransformForParticleIndex(i: number): Mat4 {
        const p = this.model.particles[i];
        return sphericalBillboard(p.position, p.size, this.model.cameraRight, this.model.cameraUp);
    }
}
