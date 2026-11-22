import {ATwoJSNodeView} from "./ATwoJSNodeView";
import {Mat4} from "../../math";
import {PlanProjection, ProjectMatrixToPlan} from "../../math/PlanProjection";

/**
 * Base class for Two.js views that draw **3D** node models (`ANodeModel3D` subclasses) in a 2D window, such as a
 * top-down floor plan of a 3D scene.
 *
 * A plain {@link ATwoJSNodeView} reduces a 3D transform to its x/y block, so a 3D node would be placed by its height
 * (y) rather than its depth (z). This class instead applies the **projected local** transform (see
 * {@link ProjectMatrixToPlan}): with the default `XZ_TOP_DOWN` projection, world x and z become the drawing's x and y,
 * and a yaw about +y becomes a 2D rotation. It still listens to the model's transform updates (`onTransformUpdate()`
 * calls `updateTransform()`), so moving the 3D node moves its drawing.
 *
 * Subclasses implement `init()` (create graphics, in plan units around the node's local origin) and `update()`
 * (restyle them, and call `updateTransform()`), like any Two.js node view.
 *
 * **Hierarchies.** Two.js views nest inside their parent view's group, and composing projected *local* transforms
 * equals projecting the *world* transform only when every rotation in the chain is about the projection axis (yaw about
 * +y for a top-down plan). Under an ancestor with pitch or roll, the drawing is approximate. A view that needs exact
 * results can override `updateTransform()` to project its model's world transform instead, but must then be attached at
 * the scene root (not under a parent view). Use {@link ATwoJSProjectedGroupNodeView} for 3D group nodes, so a 3D
 * parent passes the right projected transform to its children.
 */
export abstract class ATwoJSProjectedNodeView extends ATwoJSNodeView {
    /** Which two world axes become this drawing's x and y. Defaults to a top-down plan (`XZ_TOP_DOWN`). */
    projection: PlanProjection = PlanProjection.XZ_TOP_DOWN;

    /** Applies the model's local 3D transform, projected with `projection`, to this view's Two.js group. */
    updateTransform(): void {
        this._applyMat3ToGroup(ProjectMatrixToPlan(this._model.transform.getMatrix() as Mat4, this.projection));
    }
}
