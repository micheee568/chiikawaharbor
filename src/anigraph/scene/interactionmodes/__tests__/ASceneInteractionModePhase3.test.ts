/**
 * Tests for the newer input features in `ASceneInteractionMode`: double-clicks (timing, distance, button, the second
 * press's ordering and `doubleClickPress`, `delayClickForDoubleClick`), pointer enter/leave (including a leave held
 * back during a press), hover (`onHoverEnter`/`onHoverExit`, picking only when needed, no change during a captured
 * drag outside, exit on deactivation), and the wheel (`wheelDelta` normalization, Ctrl+wheel to `onPinch`).
 *
 * Each mode gets a fake owner whose container is a jsdom `<div>` with a 100x100 bounding rect, and whose
 * `getNodeModelAtCursor` is a stub. Pointer events are dispatched as `MouseEvent`s with pointer event names.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../nodes/2d/mesh2d/AMeshModel2D";
import {ASceneInteractionMode} from "../ASceneInteractionMode";
import type {ASceneInteractionModeOptions} from "../ASceneInteractionMode";
import {MouseButton, WHEEL_LINE_PIXELS, WHEEL_PAGE_PIXELS} from "../../../interaction";
import type {AInteractionEvent, ADragInteraction, HasInteractionModeCallbacks} from "../../../interaction";
import type {ASceneController} from "../../ASceneController";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

interface FakePointer { x?: number; y?: number; button?: number; buttons?: number; ctrlKey?: boolean; }

/** Dispatches a `MouseEvent` named `type` on `el`. */
function fire(el: HTMLElement, type: string, p: FakePointer = {}) {
    el.dispatchEvent(new MouseEvent(type, {
        clientX: p.x ?? 10, clientY: p.y ?? 10, button: p.button ?? 0, buttons: p.buttons ?? 0,
        ctrlKey: p.ctrlKey ?? false, bubbles: type !== "pointerenter" && type !== "pointerleave", cancelable: true,
    }));
}

/** A left (or other) click at (x, y). */
function click(el: HTMLElement, x: number = 10, y: number = 10, button: number = MouseButton.Left) {
    const bits = button === MouseButton.Left ? 1 : button === MouseButton.Right ? 2 : 4;
    fire(el, "pointerdown", {x, y, button, buttons: bits});
    fire(el, "pointerup", {x, y, button});
}

/** The simulated clock (ms) that `ASceneInteractionMode.Now` reads. */
let now = 1000;
const realNow = ASceneInteractionMode.Now;
beforeEach(() => { now = 1000; ASceneInteractionMode.Now = () => now; });
afterEach(() => { ASceneInteractionMode.Now = realNow; jest.useRealTimers(); });

/**
 * An active mode on a fresh 100x100 `<div>`. Each callback in `names` logs its name (hover callbacks log
 * "name:node"). `pick(x)` decides what `getNodeModelAtCursor` returns for a cursor at client x.
 */
function makeMode(names: string[], options?: ASceneInteractionModeOptions, pick?: (x: number) => any,
                  extra: HasInteractionModeCallbacks = {}) {
    const el = document.createElement("div");
    el.getBoundingClientRect = () => ({left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100, x: 0, y: 0, toJSON: () => ({})});
    const pickCalls: number[] = [];
    const owner = {
        _renderWindow: {container: el}, eventTarget: el, keyboardEventTarget: new EventTarget(),
        getNodeModelAtCursor: (event: AInteractionEvent) => {
            const x = event.cursorPosition?.x ?? 0;
            pickCalls.push(x);
            return pick ? pick(x) : undefined;
        },
    };
    const log: string[] = [];
    const flags: boolean[] = [];
    const callbacks: any = {...extra};
    for (const name of names) {
        callbacks[name] = (a: any, b: any) => {
            if (name === "onHoverEnter" || name === "onHoverExit") {
                log.push(`${name}:${a}${b === undefined ? ":noevent" : ""}`);
            } else if (name === "onPinch") {
                log.push(`onPinch:${(b as number).toFixed(3)}`);
            } else {
                log.push(name);
                if (name === "onDragStart") flags.push((b as ADragInteraction).doubleClickPress);
            }
        };
    }
    const mode = new ASceneInteractionMode("Test", owner as unknown as ASceneController, callbacks, options);
    mode.activate();
    return {el, mode, log, flags, pickCalls};
}

describe("double-click", () => {
    const names = ["onDragStart", "onDragEnd", "onClick", "onDoubleClick"];

    test("fires on the second press, before its drag start; the second release gives no click", () => {
        const {el, log, flags} = makeMode(names);
        click(el);
        now += 200;
        click(el, 12, 11);
        expect(log).toEqual(["onDragStart", "onDragEnd", "onClick", "onDoubleClick", "onDragStart", "onDragEnd"]);
        expect(flags).toEqual([false, true]);
    });

    test("a third quick click starts a new pair rather than another double-click", () => {
        const {el, log} = makeMode(["onClick", "onDoubleClick"]);
        click(el); now += 100; click(el); now += 100; click(el);
        expect(log).toEqual(["onClick", "onDoubleClick", "onClick"]);
    });

    test("too slow, too far, or a different button: two single clicks", () => {
        const slow = makeMode(["onClick", "onDoubleClick"]);
        click(slow.el); now += 400; click(slow.el);
        expect(slow.log).toEqual(["onClick", "onClick"]);

        const far = makeMode(["onClick", "onDoubleClick"]);
        click(far.el, 10, 10); now += 100; click(far.el, 20, 10);
        expect(far.log).toEqual(["onClick", "onClick"]);

        const buttons = makeMode(["onClick", "onRightClick", "onDoubleClick"]);
        click(buttons.el); now += 100; click(buttons.el, 10, 10, MouseButton.Right);
        expect(buttons.log).toEqual(["onClick", "onRightClick"]);
    });

    test("options change the timing and distance", () => {
        const {el, log} = makeMode(["onClick", "onDoubleClick"], {doubleClickMs: 500, doubleClickSlopPixels: 20});
        click(el, 10, 10); now += 450; click(el, 25, 10);
        expect(log).toEqual(["onClick", "onDoubleClick"]);
    });

    test("works for the right button too", () => {
        const {el, log} = makeMode(["onRightClick", "onDoubleClick"]);
        click(el, 10, 10, MouseButton.Right); now += 100; click(el, 10, 10, MouseButton.Right);
        expect(log).toEqual(["onRightClick", "onDoubleClick"]);
    });

    test("is off when the mode doesn't define onDoubleClick: fast clicks all stay clicks", () => {
        const {el, log} = makeMode(["onClick"]);
        click(el); now += 50; click(el); now += 50; click(el);
        expect(log).toEqual(["onClick", "onClick", "onClick"]);
    });

    test("a drag that still clicks (suppressClickAfterDrag: false) can't start a double-click", () => {
        const {el, log} = makeMode(["onClick", "onDoubleClick"], {suppressClickAfterDrag: false});
        fire(el, "pointerdown", {x: 10, buttons: 1});
        fire(el, "pointermove", {x: 30, buttons: 1});
        fire(el, "pointerup", {x: 30});
        now += 100;
        click(el, 30, 10);
        expect(log).toEqual(["onClick", "onClick"]);
    });

    test("if onDoubleClick switches the mode off, the press's drag start doesn't run", () => {
        const holder: {mode?: ASceneInteractionMode} = {};
        const log: string[] = [];
        const made = makeMode([], undefined, undefined, {
            onDragStart: () => { log.push("onDragStart"); },
            onClick: () => { log.push("onClick"); },
            onDoubleClick: () => { log.push("onDoubleClick"); holder.mode!.deactivate(); },
        });
        holder.mode = made.mode;
        click(made.el); now += 100; click(made.el);
        expect(log).toEqual(["onDragStart", "onClick", "onDoubleClick"]);
    });

    describe("delayClickForDoubleClick", () => {
        test("a single click arrives after doubleClickMs", () => {
            jest.useFakeTimers();
            const {el, log} = makeMode(["onDragEnd", "onClick", "onDoubleClick"], {delayClickForDoubleClick: true});
            click(el);
            expect(log).toEqual(["onDragEnd"]);
            jest.advanceTimersByTime(349);
            expect(log).toEqual(["onDragEnd"]);
            jest.advanceTimersByTime(2);
            expect(log).toEqual(["onDragEnd", "onClick"]);
        });

        test("a double-click drops the held click: onDoubleClick only", () => {
            jest.useFakeTimers();
            const {el, log} = makeMode(["onClick", "onDoubleClick"], {delayClickForDoubleClick: true});
            click(el); now += 100; click(el);
            jest.advanceTimersByTime(1000);
            expect(log).toEqual(["onDoubleClick"]);
        });

        test("a press that isn't a double-click delivers the held click first", () => {
            jest.useFakeTimers();
            const {el, log} = makeMode(["onDragStart", "onClick", "onDoubleClick"], {delayClickForDoubleClick: true});
            click(el, 10, 10); now += 100; click(el, 60, 10);   // too far for a double-click
            expect(log.slice(0, 3)).toEqual(["onDragStart", "onClick", "onDragStart"]);
        });

        test("deactivating drops a held click", () => {
            jest.useFakeTimers();
            const {el, mode, log} = makeMode(["onClick", "onDoubleClick"], {delayClickForDoubleClick: true});
            click(el);
            mode.deactivate();
            jest.advanceTimersByTime(1000);
            expect(log).toEqual([]);
        });
    });
});

describe("pointer enter and leave", () => {
    test("enter and leave fire once per crossing", () => {
        const {el, log} = makeMode(["onPointerEnter", "onPointerLeave"]);
        fire(el, "pointerenter"); fire(el, "pointerenter");
        fire(el, "pointerleave"); fire(el, "pointerleave");
        expect(log).toEqual(["onPointerEnter", "onPointerLeave"]);
    });

    test("a leave during a press waits until the press ends (after drag end)", () => {
        const {el, log} = makeMode(["onDragStart", "onDragEnd", "onClick", "onPointerLeave"]);
        fire(el, "pointerdown", {x: 10, buttons: 1});
        fire(el, "pointermove", {x: 50, buttons: 1});
        fire(el, "pointerleave");
        expect(log).toEqual(["onDragStart"]);
        fire(el, "pointerup", {x: 150});
        expect(log).toEqual(["onDragStart", "onDragEnd", "onPointerLeave"]);
    });

    test("leaving and coming back during a press fires neither leave nor enter", () => {
        const {el, log} = makeMode(["onPointerEnter", "onPointerLeave"]);
        fire(el, "pointerenter");
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointerleave");
        fire(el, "pointerenter");
        fire(el, "pointerup");
        expect(log).toEqual(["onPointerEnter"]);
    });

    test("leaving fires onHoverExit for the hovered node, then onPointerLeave", () => {
        const {el, log} = makeMode(["onHoverEnter", "onHoverExit", "onPointerLeave"], undefined, () => "A");
        fire(el, "pointermove", {x: 10});
        fire(el, "pointerleave");
        expect(log).toEqual(["onHoverEnter:A", "onHoverExit:A", "onPointerLeave"]);
    });
});

describe("hover", () => {
    test("enter and exit fire when the picked node changes", () => {
        const {el, log} = makeMode(["onHoverEnter", "onHoverExit"], undefined, (x) => x < 50 ? "A" : (x < 80 ? "B" : undefined));
        fire(el, "pointermove", {x: 10});
        fire(el, "pointermove", {x: 20});
        fire(el, "pointermove", {x: 60});
        fire(el, "pointermove", {x: 90});
        expect(log).toEqual(["onHoverEnter:A", "onHoverExit:A", "onHoverEnter:B", "onHoverExit:B"]);
    });

    test("no picking at all unless the mode defines a hover callback", () => {
        const {el, pickCalls} = makeMode(["onMouseMove"], undefined, () => "A");
        fire(el, "pointermove", {x: 10});
        expect(pickCalls).toEqual([]);
    });

    test("hover is frozen while a captured drag is outside the element, and the leave waits for the drag", () => {
        const {el, log} = makeMode(["onHoverEnter", "onHoverExit", "onPointerLeave", "onDragEnd"], undefined,
            (x) => x <= 100 ? "A" : undefined);
        fire(el, "pointermove", {x: 10});
        fire(el, "pointerdown", {x: 10, buttons: 1});
        fire(el, "pointermove", {x: 150, buttons: 1});   // outside, still dragging
        fire(el, "pointerleave");
        expect(log).toEqual(["onHoverEnter:A"]);
        fire(el, "pointerup", {x: 150});
        expect(log).toEqual(["onHoverEnter:A", "onDragEnd", "onHoverExit:A", "onPointerLeave"]);
    });

    test("deactivating the mode fires onHoverExit with no event", () => {
        const {el, mode, log} = makeMode(["onHoverEnter", "onHoverExit"], undefined, () => "A");
        fire(el, "pointermove", {x: 10});
        mode.deactivate();
        expect(log).toEqual(["onHoverEnter:A", "onHoverExit:A:noevent"]);
    });
});

describe("wheel and pinch", () => {
    /** Dispatches a wheel event; returns it. */
    function wheel(el: HTMLElement, deltaY: number, deltaMode: number = 0, ctrlKey: boolean = false) {
        const e = new WheelEvent("wheel", {deltaY, deltaMode, ctrlKey, bubbles: true, cancelable: true});
        el.dispatchEvent(e);
        return e;
    }

    test("wheelDelta is in pixels whatever the deltaMode, and wheel events have no button", () => {
        const deltas: number[] = [];
        const buttons: any[] = [];
        const {el} = makeMode([], undefined, undefined, {
            onWheelMove: (event: AInteractionEvent) => { deltas.push(event.wheelDelta.y); buttons.push(event.button); },
        });
        wheel(el, 3, 0); wheel(el, 3, 1); wheel(el, 1, 2);
        expect(deltas).toEqual([3, 3 * WHEEL_LINE_PIXELS, WHEEL_PAGE_PIXELS]);
        expect(buttons).toEqual([undefined, undefined, undefined]);
    });

    test("Ctrl+wheel goes to onPinch with a multiplicative factor (> 1 zooms in), and is prevented", () => {
        const {el, log} = makeMode(["onPinch", "onWheelMove"]);
        const e = wheel(el, -10, 0, true);
        wheel(el, 10, 0, true);
        wheel(el, 10, 0, false);
        expect(log).toEqual([`onPinch:${Math.exp(0.1).toFixed(3)}`, `onPinch:${Math.exp(-0.1).toFixed(3)}`, "onWheelMove"]);
        expect(e.defaultPrevented).toBe(true);
    });

    test("a large Ctrl+wheel delta (a mouse wheel, not a trackpad) is capped at PinchMaxDeltaPixels", () => {
        const {el, log} = makeMode(["onPinch"]);
        wheel(el, 200, 0, true);
        const max = ASceneInteractionMode.PinchMaxDeltaPixels;
        expect(log).toEqual([`onPinch:${Math.exp(-max * ASceneInteractionMode.PinchSensitivity).toFixed(3)}`]);
    });

    test("without onPinch, Ctrl+wheel still goes to onWheelMove", () => {
        const {el, log} = makeMode(["onWheelMove"]);
        wheel(el, 10, 0, true);
        expect(log).toEqual(["onWheelMove"]);
    });
});
