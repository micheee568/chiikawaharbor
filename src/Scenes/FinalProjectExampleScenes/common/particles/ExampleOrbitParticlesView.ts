import * as THREE from "three";
import {AGLNodeView, AGraphicElement, ALabel, NodeTransform3D} from "../../../../anigraph";
import {ExampleOrbitParticlesModel} from "./ExampleOrbitParticlesModel";

/**
 * Draws an {@link ExampleOrbitParticlesModel}: one sphere graphic per particle, all sharing one geometry and the
 * view's material. It listens for the model's particle event and moves the spheres when it fires.
 */
@ALabel("fpexamples.common.ExampleOrbitParticlesView")
export class ExampleOrbitParticlesView extends AGLNodeView {
    sphereGeometry!: THREE.BufferGeometry;
    sphereGraphics: AGraphicElement[] = [];

    get model(): ExampleOrbitParticlesModel {
        return this._model as ExampleOrbitParticlesModel;
    }

    init(): void {
        // One unit sphere geometry, shared; each graphic scales it to its particle's radius.
        this.sphereGeometry = new THREE.SphereBufferGeometry(1, 16, 12);
        for (let i = 0; i < this.model.particles.length; i++) {
            const g = AGraphicElement.Create(this.sphereGeometry, this.mainMaterial);
            this.sphereGraphics.push(g);
            this.registerAndAddGraphic(g);
        }
        // `subscribe` keeps the listener so it is removed when the view is disposed.
        this.subscribe(this.model.addParticlesListener(() => this.updateParticles()));
        this.updateParticles();
        this.setTransform(this.model.transform);
    }

    /** Moves each sphere graphic to its particle (positions are in the system's own coordinates). */
    updateParticles() {
        this.model.particles.forEach((p, i) => {
            this.sphereGraphics[i]?.setTransform(new NodeTransform3D(p.position, undefined, p.radius));
        });
    }

    update(): void {
        this.setTransform(this.model.transform);
    }

    dispose(): void {
        this.sphereGeometry?.dispose();
        super.dispose();
    }
}
