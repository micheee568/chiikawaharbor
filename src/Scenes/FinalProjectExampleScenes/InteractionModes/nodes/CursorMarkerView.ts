import * as THREE from "three";
import {AGLNodeView, ALabel} from "../../../../anigraph";
import {CursorMarkerModel} from "./CursorMarkerModel";

/**
 * Draws a {@link CursorMarkerModel} as a flat ring. It uses a plain Three.js mesh and material directly: views can
 * add any Three.js object to `this.threejs`. Because it isn't made through `registerAndAddGraphic`, the view disposes
 * of it itself in `dispose`.
 */
@ALabel("fpexamples.interactionmodes.CursorMarkerView")
export class CursorMarkerView extends AGLNodeView {
    ring?: THREE.Mesh;

    get model(): CursorMarkerModel {
        return this._model as CursorMarkerModel;
    }

    init(): void {
        // RingGeometry lies in the xy plane, which is the ground in these scenes.
        this.ring = new THREE.Mesh(
            new THREE.RingGeometry(0.25, 0.35, 32),
            new THREE.MeshBasicMaterial({color: 0x66ddff, side: THREE.DoubleSide}));
        this.threejs.add(this.ring);
        this.update();
    }

    update(): void {
        this.setTransform(this.model.transform);
    }

    dispose(): void {
        if (this.ring) {
            this.ring.geometry.dispose();
            (this.ring.material as THREE.Material).dispose();
            this.ring.removeFromParent();
        }
        super.dispose();
    }
}
