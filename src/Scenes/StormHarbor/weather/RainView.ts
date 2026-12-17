import {ALabel, Color, Mat4, NodeTransform3D, Quaternion} from "../../../anigraph";
import {AInstancedParticleSystemGraphic3D, AInstancedParticleSystemView3D} from "../../../anigraph/effects";
import {RainModel, RainParticle} from "./RainModel";

@ALabel("RainView")
export class RainView extends AInstancedParticleSystemView3D<RainParticle> {
    static UPRIGHT = Quaternion.RotationX(Math.PI / 2);

    get model(): RainModel {
        return this._model as RainModel;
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
        return new NodeTransform3D(p.position, RainView.UPRIGHT, p.size).getMat4();
    }
}
