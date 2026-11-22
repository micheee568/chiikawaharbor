/**
 * Tests for `AKeyboardInteraction`: key callbacks fire while active, and replacing a callback on an active
 * interaction keeps keys flowing (it used to rebuild the listeners without attaching them, so keys stopped).
 */
// Import order matters: see `AInteraction.test.ts` for the circular-import priming note.
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {AKeyboardInteraction} from "../DOM/AKeyboardInteraction";

new AMeshModel2D(); // priming reference only.

function press(target: EventTarget, type: "keydown" | "keyup", key: string) {
    target.dispatchEvent(new KeyboardEvent(type, {key, bubbles: true}));
}

describe("AKeyboardInteraction", () => {
    let target: HTMLDivElement;
    beforeEach(() => {
        target = document.createElement("div");
        document.body.appendChild(target);
    });
    afterEach(() => target.remove());

    test("calls the key callbacks only while active, and tracks held keys", () => {
        const down = jest.fn();
        const up = jest.fn();
        const k = AKeyboardInteraction.Create(target, down, up);
        press(target, "keydown", "a");
        expect(down).not.toHaveBeenCalled();
        k.activate();
        press(target, "keydown", "a");
        expect(down).toHaveBeenCalledTimes(1);
        expect(k.keysDownState["a"]).toBe(true);
        press(target, "keyup", "a");
        expect(up).toHaveBeenCalledTimes(1);
        expect(k.keysDownState["a"]).toBe(false);
        k.deactivate();
        press(target, "keydown", "a");
        expect(down).toHaveBeenCalledTimes(1);
    });

    test("setKeyDownCallback on an active interaction: the new callback fires once, the old one never", () => {
        const oldDown = jest.fn();
        const newDown = jest.fn();
        const k = AKeyboardInteraction.Create(target, oldDown, jest.fn());
        k.activate();
        k.setKeyDownCallback(newDown);
        expect(k.active).toBe(true);
        press(target, "keydown", "b");
        expect(newDown).toHaveBeenCalledTimes(1);
        expect(oldDown).not.toHaveBeenCalled();
    });

    test("setKeyUpCallback on an active interaction keeps key-down working and replaces key-up", () => {
        const down = jest.fn();
        const oldUp = jest.fn();
        const newUp = jest.fn();
        const k = AKeyboardInteraction.Create(target, down, oldUp);
        k.activate();
        k.setKeyUpCallback(newUp);
        press(target, "keydown", "c");
        press(target, "keyup", "c");
        expect(down).toHaveBeenCalledTimes(1);
        expect(newUp).toHaveBeenCalledTimes(1);
        expect(oldUp).not.toHaveBeenCalled();
    });

    test("setting a callback on an inactive interaction doesn't attach anything", () => {
        const down = jest.fn();
        const k = AKeyboardInteraction.Create(target, undefined, undefined);
        k.setKeyDownCallback(down);
        press(target, "keydown", "d");
        expect(down).not.toHaveBeenCalled();
        expect(k.active).toBeFalsy();
    });
});
