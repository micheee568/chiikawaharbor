/**
 * Tests for how `ASceneInteractionMode` routes presses (interaction Phases 1-2): button-specific drag callbacks
 * ("most specific handler wins"), the `dragButtons` option, synthesized clicks with the click slop (`onClick`,
 * `onRightClick`, `onMiddleClick`), callback order, option changes mid-drag, cancel, macOS Ctrl+click, and the
 * context-menu and middle-button suppression.
 *
 * Each mode gets a fake owner whose render-window container is a jsdom `<div>`. jsdom has no `PointerEvent`, so the
 * tests dispatch `MouseEvent`s with pointer event names (as `ADragInteractionLifecycle.test.ts` does).
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../nodes/2d/mesh2d/AMeshModel2D";
import {ASceneInteractionMode} from "../ASceneInteractionMode";
import type {ASceneInteractionModeOptions} from "../ASceneInteractionMode";
import {MouseButton} from "../../../interaction";
import type {AInteractionEvent, ADragInteraction, HasInteractionModeCallbacks} from "../../../interaction";
import type {ASceneController} from "../../ASceneController";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** Fields of a synthetic pointer event. Positions are client pixels; the test element sits at the page origin. */
interface FakePointer {
    x?: number;
    y?: number;
    button?: number;
    buttons?: number;
    ctrlKey?: boolean;
}

/** Dispatches a `MouseEvent` named `type` on `el` and returns it (so tests can check `defaultPrevented`). */
function fire(el: HTMLElement, type: string, p: FakePointer = {}) {
    const event = new MouseEvent(type, {
        clientX: p.x ?? 0, clientY: p.y ?? 0, button: p.button ?? 0, buttons: p.buttons ?? 0,
        ctrlKey: p.ctrlKey ?? false, bubbles: true, cancelable: true,
    });
    el.dispatchEvent(event);
    return event;
}

/** The `buttons` bitmask while only `button` is held. */
function held(button: MouseButton) {
    return button === MouseButton.Left ? 1 : button === MouseButton.Right ? 2 : 4;
}

/** Press `button` at (0, 0), move to (dx, 0), and release there. */
function gesture(el: HTMLElement, button: MouseButton, dx: number, extra: FakePointer = {}) {
    fire(el, "pointerdown", {x: 0, button, buttons: held(button), ...extra});
    if (dx !== 0) {
        fire(el, "pointermove", {x: dx, buttons: held(button), ...extra});
    }
    fire(el, "pointerup", {x: dx, button, ...extra});
}

/** Every pointer callback name, so `makeMode` can log whichever ones a test asks for. */
type PointerCallbackName =
    'onDragStart' | 'onDragMove' | 'onDragEnd' | 'onClick' | 'onRightClick' | 'onMiddleClick' |
    'onRightDragStart' | 'onRightDragMove' | 'onRightDragEnd' |
    'onMiddleDragStart' | 'onMiddleDragMove' | 'onMiddleDragEnd';

/**
 * Builds an active mode on a fresh `<div>` with the named callbacks, each of which appends its name to `log`.
 * @param names the callbacks the mode defines
 * @param options the mode's options
 */
function makeMode(names: PointerCallbackName[], options?: ASceneInteractionModeOptions) {
    const el = document.createElement("div");
    const owner = {_renderWindow: {container: el}, eventTarget: el, keyboardEventTarget: new EventTarget()};
    const log: string[] = [];
    const interactions: ADragInteraction[] = [];
    const callbacks: HasInteractionModeCallbacks = {};
    for (const name of names) {
        (callbacks as any)[name] = (event: AInteractionEvent, interaction: ADragInteraction) => {
            log.push(name);
            interactions.push(interaction);
        };
    }
    const mode = new ASceneInteractionMode("Test", owner as unknown as ASceneController, callbacks, options);
    mode.activate();
    return {el, mode, log, interactions};
}

afterEach(() => {
    ASceneInteractionMode.TreatCtrlClickAsRightClick = false;
});

describe("ASceneInteractionMode options", () => {
    test("options are filled in with the defaults", () => {
        const mode = new ASceneInteractionMode("Plain");
        expect(mode.options).toEqual({
            dragButtons: [MouseButton.Left], clickSlopPixels: 3, suppressClickAfterDrag: true,
            doubleClickMs: 350, doubleClickSlopPixels: 5, delayClickForDoubleClick: false, preventScrollKeys: true,
        });
    });

    test("passed options override the defaults; each mode gets its own copy", () => {
        const a = new ASceneInteractionMode("A", undefined, undefined, {clickSlopPixels: 8});
        const b = new ASceneInteractionMode("B");
        expect(a.options.clickSlopPixels).toBe(8);
        expect(a.options.suppressClickAfterDrag).toBe(true);
        a.options.dragButtons.push(MouseButton.Middle);
        expect(b.options.dragButtons).toEqual([MouseButton.Left]);
    });

    test("a subclass can merge its own defaults in the super call", () => {
        class SlopMode extends ASceneInteractionMode {
            constructor(name?: string, owner?: ASceneController, callbacks?: HasInteractionModeCallbacks,
                        options?: ASceneInteractionModeOptions) {
                super(name, owner, callbacks, {clickSlopPixels: 4, ...options});
            }
        }
        expect(new SlopMode("S").options.clickSlopPixels).toBe(4);
        expect(new SlopMode("S", undefined, undefined, {clickSlopPixels: 9}).options.clickSlopPixels).toBe(9);
    });
});

describe("ASceneInteractionMode left button", () => {
    test("click: drag start, drag end, then click", () => {
        const {el, log} = makeMode(['onDragStart', 'onDragMove', 'onDragEnd', 'onClick']);
        gesture(el, MouseButton.Left, 2);   // within the 3-pixel slop
        expect(log).toEqual(['onDragStart', 'onDragMove', 'onDragEnd', 'onClick']);
    });

    test("drag: no click after a press that moved past the slop", () => {
        const {el, log} = makeMode(['onDragStart', 'onDragMove', 'onDragEnd', 'onClick']);
        gesture(el, MouseButton.Left, 10);
        expect(log).toEqual(['onDragStart', 'onDragMove', 'onDragEnd']);
    });

    test("suppressClickAfterDrag: false gives a click after a drag too", () => {
        const {el, log} = makeMode(['onDragEnd', 'onClick'], {suppressClickAfterDrag: false});
        gesture(el, MouseButton.Left, 10);
        expect(log).toEqual(['onDragEnd', 'onClick']);
    });

    test("clickSlopPixels sets both the click decision and interaction.exceededClickSlop", () => {
        const {el, log, interactions} = makeMode(['onDragEnd', 'onClick'], {clickSlopPixels: 10});
        gesture(el, MouseButton.Left, 6);
        expect(log).toEqual(['onDragEnd', 'onClick']);
        expect(interactions[0].exceededClickSlop).toBe(false);
        expect(interactions[0].clickSlopPixels).toBe(10);
    });

    test("a cancelled press ends the drag but never clicks", () => {
        const {el, log} = makeMode(['onDragStart', 'onDragEnd', 'onClick']);
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointercancel");
        expect(log).toEqual(['onDragStart', 'onDragEnd']);
    });

    test("left drags don't reach the generic handlers when Left isn't in dragButtons, but clicks still fire", () => {
        const {el, log} = makeMode(['onDragStart', 'onDragEnd', 'onClick'], {dragButtons: []});
        gesture(el, MouseButton.Left, 0);
        expect(log).toEqual(['onClick']);
    });
});

describe("ASceneInteractionMode button routing", () => {
    test("a middle drag reaches nothing in a mode with only generic drag callbacks", () => {
        const {el, log} = makeMode(['onDragStart', 'onDragMove', 'onDragEnd', 'onClick']);
        gesture(el, MouseButton.Middle, 10);
        gesture(el, MouseButton.Right, 10);
        expect(log).toEqual([]);
    });

    test("middle presses go to onMiddleDrag* when any is defined; a still middle press is a middle click", () => {
        const {el, log} = makeMode(['onDragStart', 'onMiddleDragMove', 'onMiddleClick']);
        gesture(el, MouseButton.Middle, 10);
        expect(log).toEqual(['onMiddleDragMove']);
        log.length = 0;
        gesture(el, MouseButton.Middle, 0);
        expect(log).toEqual(['onMiddleClick']);
    });

    test("right drag fires the right-drag callbacks and no right click; a right click fires both ends and the click", () => {
        const {el, log} = makeMode(['onDragStart', 'onRightDragStart', 'onRightDragMove', 'onRightDragEnd', 'onRightClick']);
        gesture(el, MouseButton.Right, 10);
        expect(log).toEqual(['onRightDragStart', 'onRightDragMove', 'onRightDragEnd']);
        log.length = 0;
        gesture(el, MouseButton.Right, 0);
        expect(log).toEqual(['onRightDragStart', 'onRightDragEnd', 'onRightClick']);
    });

    test("right click works in a mode with no right-drag callbacks (the MouseInput scene's case)", () => {
        const {el, log} = makeMode(['onDragStart', 'onDragEnd', 'onClick', 'onRightClick']);
        gesture(el, MouseButton.Right, 0);
        expect(log).toEqual(['onRightClick']);
    });

    test("dragButtons can send other buttons to the generic callbacks", () => {
        const {el, log, interactions} = makeMode(['onDragStart'],
            {dragButtons: [MouseButton.Left, MouseButton.Middle, MouseButton.Right]});
        gesture(el, MouseButton.Right, 10);
        gesture(el, MouseButton.Middle, 10);
        expect(log).toEqual(['onDragStart', 'onDragStart']);
        expect(interactions[0].dragButton).toBe(MouseButton.Middle); // the same interaction, now on its second drag
    });

    test("a specific handler wins over dragButtons", () => {
        const {el, log} = makeMode(['onDragStart', 'onRightDragStart'], {dragButtons: [MouseButton.Left, MouseButton.Right]});
        gesture(el, MouseButton.Right, 10);
        expect(log).toEqual(['onRightDragStart']);
    });

    test("subclass overrides count as defined for routing", () => {
        const log: string[] = [];
        class PanMode extends ASceneInteractionMode {
            onMiddleDragMove(event: AInteractionEvent, interaction: ADragInteraction) { log.push('pan'); }
        }
        const el = document.createElement("div");
        const owner = {_renderWindow: {container: el}, eventTarget: el, keyboardEventTarget: new EventTarget()};
        const mode = new PanMode("Pan", owner as unknown as ASceneController);
        mode.activate();
        gesture(el, MouseButton.Middle, 10);
        expect(log).toEqual(['pan']);
    });
});

describe("ASceneInteractionMode option changes", () => {
    test("changing dragButtons mid-drag doesn't reroute the drag in progress; the next press uses the new value", () => {
        const {el, mode, log} = makeMode(['onDragStart', 'onDragMove', 'onDragEnd', 'onClick']);
        fire(el, "pointerdown", {x: 0, buttons: 1});
        mode.options.dragButtons = [];
        fire(el, "pointermove", {x: 10, buttons: 1});
        fire(el, "pointerup", {x: 10});
        expect(log).toEqual(['onDragStart', 'onDragMove', 'onDragEnd']);
        log.length = 0;
        gesture(el, MouseButton.Left, 10);
        expect(log).toEqual([]);
    });

    test("callbacks are read at the press, so a callback replaced later is used from the next press", () => {
        const {el, mode, log} = makeMode(['onClick']);
        mode.onClick = () => { log.push('replaced'); };
        gesture(el, MouseButton.Left, 0);
        expect(log).toEqual(['replaced']);
    });
});

describe("ASceneInteractionMode macOS Ctrl+click", () => {
    test("with the Mac setting, Ctrl+left is routed as right: right click, not left click", () => {
        ASceneInteractionMode.TreatCtrlClickAsRightClick = true;
        const {el, log, interactions} = makeMode(['onDragStart', 'onClick', 'onRightClick']);
        gesture(el, MouseButton.Left, 0, {ctrlKey: true});
        expect(log).toEqual(['onRightClick']);
        expect(interactions[0].routedButton).toBe(MouseButton.Right);
        expect(interactions[0].dragButton).toBe(MouseButton.Left);
    });

    test("a Ctrl+left right-drag isn't ended by its own moves (the drag's physical button is still Left)", () => {
        ASceneInteractionMode.TreatCtrlClickAsRightClick = true;
        const {el, log} = makeMode(['onRightDragStart', 'onRightDragMove', 'onRightDragEnd']);
        fire(el, "pointerdown", {x: 0, button: MouseButton.Left, buttons: 1, ctrlKey: true});
        fire(el, "pointermove", {x: 5, buttons: 1, ctrlKey: true});
        fire(el, "pointermove", {x: 9, buttons: 1, ctrlKey: true});
        fire(el, "pointerup", {x: 9, button: MouseButton.Left, ctrlKey: true});
        expect(log).toEqual(['onRightDragStart', 'onRightDragMove', 'onRightDragMove', 'onRightDragEnd']);
    });

    test("without the Mac setting, Ctrl+left is an ordinary left click", () => {
        const {el, log} = makeMode(['onClick', 'onRightClick']);
        gesture(el, MouseButton.Left, 0, {ctrlKey: true});
        expect(log).toEqual(['onClick']);
    });
});

describe("ASceneInteractionMode browser defaults", () => {
    test("the context menu is blocked, and contextmenu doesn't fire onRightClick", () => {
        const {el, log} = makeMode(['onRightClick']);
        const event = fire(el, "contextmenu", {button: MouseButton.Right});
        expect(event.defaultPrevented).toBe(true);
        expect(log).toEqual([]);
    });

    test("middle mousedown/auxclick are blocked only while the mode handles the middle button", () => {
        const plain = makeMode(['onDragStart']);
        expect(fire(plain.el, "mousedown", {button: MouseButton.Middle}).defaultPrevented).toBe(false);
        expect(fire(plain.el, "auxclick", {button: MouseButton.Middle}).defaultPrevented).toBe(false);

        const panning = makeMode(['onMiddleDragMove']);
        expect(fire(panning.el, "mousedown", {button: MouseButton.Middle}).defaultPrevented).toBe(true);
        expect(fire(panning.el, "auxclick", {button: MouseButton.Middle}).defaultPrevented).toBe(true);
        expect(fire(panning.el, "mousedown", {button: MouseButton.Left}).defaultPrevented).toBe(false);

        // Read at each event: adding Middle to dragButtons turns it on.
        plain.mode.options.dragButtons = [MouseButton.Left, MouseButton.Middle];
        expect(fire(plain.el, "mousedown", {button: MouseButton.Middle}).defaultPrevented).toBe(true);
    });
});
