/**
 * Tests for the default per-frame callback of {@link ABasicSceneController} (`_basicAnimationFrameCallback`), which
 * the 3D starter controller uses.
 *
 * The app state's frame loop (`AFrameLoop`) steps the scene model before any window draws, so this callback must NOT
 * call `model.timeUpdate` (that would step the model twice per frame). It updates the controller, then renders the
 * passes.
 *
 * A real controller needs a WebGL context, so these call the real prototype method on a small fake `this`.
 */
// Load a higher-level module first; the engine has a circular import that only resolves in this order.
import {AMeshModel2D} from "../../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {ABasicSceneController} from "../ABasicSceneController";

new AMeshModel2D();

describe("ABasicSceneController._basicAnimationFrameCallback", () => {
    test("updates the controller, then renders, without stepping the model", () => {
        const calls: string[] = [];
        const modelTimeUpdate = jest.fn((..._args: any[]) => {calls.push("model.timeUpdate");});
        const fakeThis = {
            model: {clock: {time: 1.0, currentTime: 1.012}, timeUpdate: modelTimeUpdate},
            timeUpdate: () => calls.push("controller.timeUpdate"),
            renderPasses: () => calls.push("render"),
        };

        ABasicSceneController.prototype._basicAnimationFrameCallback.call(fakeThis, {} as any);

        expect(modelTimeUpdate).not.toHaveBeenCalled();
        expect(calls).toEqual(["controller.timeUpdate", "render"]);
    });
});
