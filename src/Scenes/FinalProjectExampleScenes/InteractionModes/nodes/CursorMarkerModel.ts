import {ANodeModel3D, ASerializable, V3, Vec3} from "../../../../anigraph";

/**
 * A ring on the ground that shows where a click would place something (the Place mode moves it). It isn't pickable,
 * so it never gets in the way of picking what's under the cursor.
 */
@ASerializable("fpexamples.interactionmodes.CursorMarkerModel")
export class CursorMarkerModel extends ANodeModel3D {
    constructor() {
        super();
        this.pickable = false;
        this.visible = false;
    }

    /** Shows the marker at ground point `p`, or hides it if `p` is undefined. */
    showAt(p: Vec3 | undefined) {
        if (p) {
            // A little above the ground so it isn't hidden by it.
            this.prsa.position = V3(p.x, p.y, p.z + 0.02);
            this.visible = true;
        } else {
            this.visible = false;
        }
    }
}
