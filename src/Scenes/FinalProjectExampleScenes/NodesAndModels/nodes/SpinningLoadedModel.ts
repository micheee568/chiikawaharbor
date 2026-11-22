import {ASerializable, Mat4, Quaternion, V3, Vec3} from "../../../../anigraph";
import {ALoadedModel3D} from "../../../../anigraph/scene/nodes/loaded/ALoadedModel3D";

/**
 * # A loaded 3D model that turns in place
 *
 * A node whose geometry comes from a model file (`.obj`, `.glb`/`.gltf` or `.ply`), loaded by the `AssetManager`.
 * It extends the engine's `ALoadedModel3D`, which already has a view (`ALoadedView3D`).
 *
 * It also shows the **two ways a 3D node can store its transform**:
 * - **PRSA** (`NodeTransform3D`, the default): position, rotation (a quaternion), scale and anchor, edited through
 *   `node.prsa`. Easy to animate one part at a time.
 * - **A matrix** (`Mat4`): any 4x4 matrix, built from products like `T * R * S`. Call `convertTransformToMatrix()`
 *   first; after that, `node.prsa` throws, and you set the transform with `setTransform(matrix)`.
 * Set `useMatrix` to pick which one `timeUpdate` uses. Both give the same motion here.
 */
@ASerializable("fpexamples.nodesandmodels.SpinningLoadedModel")
export class SpinningLoadedModel extends ALoadedModel3D {
    /** Where the model stands, in world coordinates. */
    home: Vec3 = V3();
    /** Uniform scale. */
    size: number = 1;
    /** Turns per second about the up (z) axis. */
    spinSpeed: number = 0.1;
    /** If true, the transform is a `Mat4`; if false, a `NodeTransform3D` (PRSA). */
    useMatrix: boolean = false;

    /** Sets where the model stands, its size and spin, and which transform representation it uses. */
    configure(home: Vec3, size: number, spinSpeed: number, useMatrix: boolean) {
        this.home = home;
        this.size = size;
        this.spinSpeed = spinSpeed;
        this.useMatrix = useMatrix;
        if (useMatrix) {
            this.convertTransformToMatrix();
        }
        this.timeUpdate(0);
    }

    timeUpdate(t: number, ...args: any[]) {
        super.timeUpdate(t, ...args);
        const angle = 2 * Math.PI * this.spinSpeed * t;
        if (this.useMatrix) {
            // Read right to left: scale, then rotate about z, then move to `home`.
            this.setTransform(
                Mat4.Translation3D(this.home)
                    .times(Mat4.RotationZ(angle))
                    .times(Mat4.Scale3D(this.size))
            );
        } else {
            // The same transform as PRSA fields.
            this.prsa.position = this.home;
            this.prsa.rotation = Quaternion.RotationZ(angle);
            this.prsa.scale = this.size;
        }
    }
}
