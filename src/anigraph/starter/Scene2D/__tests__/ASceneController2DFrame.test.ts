/**
 * Tests for the default per-frame callback of {@link ASceneController2D} (`onAnimationFrameCallback`).
 *
 * The app state's frame loop (`AFrameLoop`) steps the scene model before any window draws, so the controller's frame
 * callback must NOT call `model.timeUpdate` (that would step the model twice per frame). It updates the controller
 * (`timeUpdate()`, interaction modes), then clears and renders.
 *
 * Building a real controller needs a WebGL context, so these call the real prototype method on a small fake `this`
 * that has only the members the method reads (the same technique as `scene/__tests__/ASceneController.test.ts`).
 */
// Load a higher-level module first; the engine has a circular import that only resolves in this order.
import {AMeshModel2D} from "../../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {ASceneController2D} from "../ASceneController2D";

new AMeshModel2D();

/** Makes a fake controller that records the order of the calls made during one frame. */
function makeFakeController() {
    const calls: string[] = [];
    const modelTimeUpdate = jest.fn((..._args: any[]) => {calls.push("model.timeUpdate");});
    const fakeThis = {
        model: {clock: {time: 0.984, currentTime: 1.0}, timeUpdate: modelTimeUpdate},
        timeUpdate: () => calls.push("controller.timeUpdate"),
        getThreeJSScene: () => "scene",
        getThreeJSCamera: () => "camera",
    };
    const context = {
        renderer: {
            clear: () => calls.push("clear"),
            render: () => calls.push("render"),
        },
    };
    return {fakeThis, context, calls, modelTimeUpdate};
}

describe("ASceneController2D.onAnimationFrameCallback", () => {
    test("does not step the model (the app state's frame loop does)", () => {
        const {fakeThis, context, modelTimeUpdate} = makeFakeController();

        ASceneController2D.prototype.onAnimationFrameCallback.call(fakeThis, context as any);

        expect(modelTimeUpdate).not.toHaveBeenCalled();
    });

    test("updates the controller, then clears and renders", () => {
        const {fakeThis, context, calls} = makeFakeController();

        ASceneController2D.prototype.onAnimationFrameCallback.call(fakeThis, context as any);

        expect(calls).toEqual(["controller.timeUpdate", "clear", "render"]);
    });
});
