import {ALabel, Color, Mat4, NodeTransform3D, Quaternion} from "../../../../anigraph";
import {AInstancedParticleSystemGraphic3D, AInstancedParticleSystemView3D} from "../../../../anigraph/effects";
import {ExampleParticleStreamModel, StreamParticle} from "./ExampleParticleStreamModel";

/**
 * Draws an {@link ExampleParticleStreamModel} with one instanced graphic: a unit square drawn once per particle, each
 * copy with its own transform matrix and color.
 *
 * **The quads keep a fixed orientation in the world:** each stands upright (in the xz plane, facing -y). They never
 * turn toward the camera, so seen from the side they turn edge-on and disappear.
 */
@ALabel("fpexamples.common.ExampleParticleStreamView")
export class ExampleParticleStreamView extends AInstancedParticleSystemView3D<StreamParticle> {
    /** Turns the unit square (which lies in the xy plane) upright, into the xz plane. */
    static UPRIGHT = Quaternion.RotationX(Math.PI / 2);

    get model(): ExampleParticleStreamModel {
        return this._model as ExampleParticleStreamModel;
    }

    /** Creates the instanced graphic, with one instance per particle. */
    createParticlesElement(): AInstancedParticleSystemGraphic3D {
        return AInstancedParticleSystemGraphic3D.Create(this.model.particles.length, this.mainMaterial);
    }

    /** Writes every particle into the instanced graphic. Called each time the model signals a particle update. */
    updateParticles() {
        for (let i = 0; i < this.model.particles.length; i++) {
            if (!this.model.particles[i].visible) {
                // A zero matrix collapses the quad to a point, so a hidden particle draws nothing.
                this.particlesElement.setMatrixAt(i, Mat4.Zeros());
            } else {
                // `useOpacity = true` packs the color's alpha into an unused entry of the matrix; the shader unpacks it.
                this.particlesElement.setMatrixAndColorAt(i, this._getTransformForParticleIndex(i),
                    this._getColorForParticleIndex(i), true);
            }
        }
        // Tell Three.js to re-upload the instance data.
        this.particlesElement.setNeedsUpdate();
    }

    _getColorForParticleIndex(i: number): Color {
        return this.model.particles[i].color;
    }

    /** The particle's position, the fixed upright orientation, and its size. */
    _getTransformForParticleIndex(i: number): Mat4 {
        const p = this.model.particles[i];
        return new NodeTransform3D(p.position, ExampleParticleStreamView.UPRIGHT, p.size).getMat4();
    }
}
