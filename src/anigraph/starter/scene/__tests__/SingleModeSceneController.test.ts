/**
 * Tests for `SingleModeSceneController`. `_beforeInitScene` must run the inherited `ABasicSceneController._beforeInitScene`,
 * which subscribes the controller to the control panel's interaction-mode dropdown (`addInteractionModeAppState`).
 * Its keyboard interaction must listen on the controller's `keyboardEventTarget` (the app state's keyboard dispatcher
 * feeds it), not on the canvas or the document.
 *
 * Building a real scene controller needs a browser (WebGL), so the method is called on a stand-in object that has
 * only what the method under test touches. `super` inside the method still resolves to `ABasicSceneController`.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {V3} from "../../../math";
import {SingleModeSceneController} from "../SingleModeSceneController";
import {AKeyboardInteraction} from "../../../interaction";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

describe("SingleModeSceneController._beforeInitScene", () => {
    test("calls the inherited _beforeInitScene (dropdown wiring) and still moves the camera to (0, 0, 10)", () => {
        const fake = {
            renderWindow: undefined,
            onWindowResize: jest.fn(),
            cameraModel: {setPosition: jest.fn()},
            addInteractionModeAppState: jest.fn(),
        };
        SingleModeSceneController.prototype._beforeInitScene.call(fake as any);

        expect(fake.addInteractionModeAppState).toHaveBeenCalledTimes(1);
        expect(fake.cameraModel.setPosition).toHaveBeenCalledTimes(1);
        const position = fake.cameraModel.setPosition.mock.calls[0][0];
        expect(position.elements).toEqual(V3(0, 0, 10).elements);
    });
});

describe("SingleModeSceneController keyboard input goes through the app state's dispatcher", () => {
    function makeFake() {
        return {
            keyboardEventTarget: new EventTarget(),
            onKeyDown: jest.fn(),
            onKeyUp: jest.fn(),
        };
    }

    test("the keyboard interaction listens on keyboardEventTarget, not the document", () => {
        const fake = makeFake();
        const k: AKeyboardInteraction = SingleModeSceneController.prototype._createKeyboardInteraction.call(fake as any);
        k.activate();

        // A key the dispatcher routes to this window arrives on keyboardEventTarget.
        fake.keyboardEventTarget.dispatchEvent(new KeyboardEvent("keydown", {key: "w"}));
        expect(fake.onKeyDown).toHaveBeenCalledTimes(1);
        expect(k.keysDownState["w"]).toBe(true);
        fake.keyboardEventTarget.dispatchEvent(new KeyboardEvent("keyup", {key: "w"}));
        expect(fake.onKeyUp).toHaveBeenCalledTimes(1);

        // A raw document key press (meant for whichever window the dispatcher picks) does not reach it directly.
        document.dispatchEvent(new KeyboardEvent("keydown", {key: "x", bubbles: true}));
        expect(fake.onKeyDown).toHaveBeenCalledTimes(1);
        k.deactivate();
    });

    test("two controllers each hear only the keys dispatched to their own target", () => {
        const a = makeFake();
        const b = makeFake();
        const ka: AKeyboardInteraction = SingleModeSceneController.prototype._createKeyboardInteraction.call(a as any);
        const kb: AKeyboardInteraction = SingleModeSceneController.prototype._createKeyboardInteraction.call(b as any);
        ka.activate();
        kb.activate();
        a.keyboardEventTarget.dispatchEvent(new KeyboardEvent("keydown", {key: "a"}));
        expect(a.onKeyDown).toHaveBeenCalledTimes(1);
        expect(b.onKeyDown).not.toHaveBeenCalled();
        ka.deactivate();
        kb.deactivate();
    });
});
