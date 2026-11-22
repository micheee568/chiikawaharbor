import {ATwoJSProjectedNodeView} from "./ATwoJSProjectedNodeView";

/**
 * Two.js view for a **3D** node model that draws nothing itself but carries its (projected) transform to its
 * children: the 3D counterpart of {@link ATwoJSGroupNodeView}. It is the "group view" a Two.js window uses for 3D models
 * (for example `AGroupNodeModel3D`, a 3D camera, or a light that the window doesn't draw), so a 3D parent passes the
 * correct projected transform to the views of its children. See {@link ATwoJSProjectedNodeView} for the projection
 * and its limits.
 */
export class ATwoJSProjectedGroupNodeView extends ATwoJSProjectedNodeView {
    /** Creates nothing: a group has no geometry. */
    init(): void {
        // No geometry — groups only propagate transforms.
    }

    /** Re-applies the group's projected transform. */
    update(): void {
        this.updateTransform();
    }
}
