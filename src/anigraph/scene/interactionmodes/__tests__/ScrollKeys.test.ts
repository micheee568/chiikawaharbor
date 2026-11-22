/**
 * Tests for `ASceneInteractionModeOptions.preventScrollKeys`: page-scrolling keys (arrows, Space, Page Up/Down, Home,
 * End) get `preventDefault()` while the pointer is over the mode's window, so they don't also scroll a page taller than
 * the window, and the mode still receives them (`onKeyDown` and `keysDownState`). Keys with Ctrl/Cmd/Alt, keys typed
 * into a text field, keys while the pointer is elsewhere, other keys, and modes that opt out are left alone.
 *
 * Each mode gets a fake owner whose container is a jsdom `<div>` and whose `keyboardEventTarget` is an `EventTarget`.
 * Key events are dispatched into that target, the way the app's key dispatcher does (`AppState.dispatchKeyEvent`).
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../nodes/2d/mesh2d/AMeshModel2D";
import {ASceneInteractionMode} from "../ASceneInteractionMode";
import type {ASceneInteractionModeOptions} from "../ASceneInteractionMode";
import type {ASceneController} from "../../ASceneController";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** An active mode on a fresh `<div>`, logging each `onKeyDown` key. */
function makeMode(options?: ASceneInteractionModeOptions) {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const keyboardEventTarget = new EventTarget();
    const owner = {_renderWindow: {container: el}, eventTarget: el, keyboardEventTarget, getNodeModelAtCursor: () => undefined};
    const keys: string[] = [];
    const mode = new ASceneInteractionMode("Test", owner as unknown as ASceneController,
        {onKeyDown: (event: any) => keys.push(event.DOMEvent.key)}, options);
    mode.activate();
    return {el, mode, keys, keyboardEventTarget};
}

/** Dispatches a cancelable key-down into `target`, optionally carrying an `originalEvent` whose target is `from`. */
function keyDown(target: EventTarget, key: string, init: KeyboardEventInit = {}, from?: EventTarget): KeyboardEvent {
    const e = new KeyboardEvent("keydown", {key, cancelable: true, ...init});
    if (from) (e as any).originalEvent = {target: from};
    target.dispatchEvent(e);
    return e;
}

/** Moves the pointer into (or out of) `el`. */
function pointer(el: HTMLElement, type: "pointerenter" | "pointerleave") {
    el.dispatchEvent(new MouseEvent(type, {clientX: 10, clientY: 10, bubbles: false}));
}

describe("preventScrollKeys", () => {
    test("is on by default", () => {
        expect(ASceneInteractionMode.DefaultOptions().preventScrollKeys).toBe(true);
    });

    test("scroll keys over the window are prevented, and the mode still gets them", () => {
        const {el, keys, keyboardEventTarget} = makeMode();
        pointer(el, "pointerenter");
        for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "PageUp", "PageDown", "Home", "End"]) {
            expect(keyDown(keyboardEventTarget, key).defaultPrevented).toBe(true);
        }
        expect(keys).toEqual(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "PageUp", "PageDown", "Home", "End"]);
    });

    test("held-key state is still recorded (modes that poll keys, like a walk mode)", () => {
        const {el, mode, keyboardEventTarget} = makeMode();
        pointer(el, "pointerenter");
        keyDown(keyboardEventTarget, "ArrowUp");
        expect(mode.getKeyDownState()["ArrowUp"]).toBe(true);
    });

    test("not prevented when the pointer is outside the window", () => {
        const {el, keys, keyboardEventTarget} = makeMode();
        pointer(el, "pointerenter");
        pointer(el, "pointerleave");
        expect(keyDown(keyboardEventTarget, "ArrowDown").defaultPrevented).toBe(false);
        expect(keys).toEqual(["ArrowDown"]);
    });

    test("not prevented before any enter/leave when the element isn't hovered", () => {
        const {keyboardEventTarget} = makeMode();
        expect(keyDown(keyboardEventTarget, "ArrowDown").defaultPrevented).toBe(false);
    });

    test("not prevented with Ctrl, Cmd or Alt held", () => {
        const {el, keyboardEventTarget} = makeMode();
        pointer(el, "pointerenter");
        expect(keyDown(keyboardEventTarget, "ArrowDown", {ctrlKey: true}).defaultPrevented).toBe(false);
        expect(keyDown(keyboardEventTarget, "ArrowDown", {metaKey: true}).defaultPrevented).toBe(false);
        expect(keyDown(keyboardEventTarget, "ArrowDown", {altKey: true}).defaultPrevented).toBe(false);
    });

    test("not prevented for keys typed into a text field", () => {
        const {el, keyboardEventTarget} = makeMode();
        pointer(el, "pointerenter");
        expect(keyDown(keyboardEventTarget, " ", {}, document.createElement("input")).defaultPrevented).toBe(false);
        expect(keyDown(keyboardEventTarget, "ArrowDown", {}, document.createElement("textarea")).defaultPrevented).toBe(false);
        expect(keyDown(keyboardEventTarget, "ArrowDown", {}, document.createElement("div")).defaultPrevented).toBe(true);
    });

    test("other keys are left alone", () => {
        const {el, keyboardEventTarget} = makeMode();
        pointer(el, "pointerenter");
        expect(keyDown(keyboardEventTarget, "w").defaultPrevented).toBe(false);
        expect(keyDown(keyboardEventTarget, "Tab").defaultPrevented).toBe(false);
    });

    test("a mode can opt out", () => {
        const {el, keys, keyboardEventTarget} = makeMode({preventScrollKeys: false});
        pointer(el, "pointerenter");
        expect(keyDown(keyboardEventTarget, "ArrowDown").defaultPrevented).toBe(false);
        expect(keys).toEqual(["ArrowDown"]);
    });
});
