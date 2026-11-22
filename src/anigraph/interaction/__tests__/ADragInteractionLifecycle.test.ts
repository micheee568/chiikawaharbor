/**
 * Tests for `ADragInteraction`'s drag lifecycle, driven by real DOM events dispatched on a jsdom element: pointer
 * capture, the movement fields (`dragDelta`, `dragTotal`, `exceededClickSlop`, `dragButton`), the ways a drag can
 * end (pointer-up, the drag's own button released mid-chord, `pointercancel`, `lostpointercapture`), ignoring other
 * pointers, recovering from a missed release, and switching the interaction off mid-drag.
 *
 * jsdom has no `PointerEvent` and no pointer capture, so the tests dispatch `MouseEvent`s with pointer event names,
 * add a `pointerId` where one matters, and stub the element's capture methods.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {MouseButton} from "../AInteraction";
import {ADragInteraction} from "../ADragInteraction";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** Fields of a synthetic pointer event. Positions are client pixels; the test element sits at the page origin. */
interface FakePointer {
    x?: number;
    y?: number;
    button?: number;
    buttons?: number;
    pointerId?: number;
}

/** Dispatches a `MouseEvent` named like a pointer event on `el`, with an optional `pointerId`. */
function fire(el: HTMLElement, type: string, p: FakePointer = {}) {
    const event = new MouseEvent(type, {
        clientX: p.x ?? 0, clientY: p.y ?? 0, button: p.button ?? 0, buttons: p.buttons ?? 0,
        bubbles: true, cancelable: true,
    });
    if (p.pointerId !== undefined) {
        Object.defineProperty(event, "pointerId", {value: p.pointerId});
    }
    el.dispatchEvent(event);
}

/**
 * Makes an active drag interaction on a fresh `<div>` with capture stubs. Each callback appends its name to `log`;
 * the move and end callbacks also record the movement fields as they were during that callback.
 */
function makeDrag() {
    const el = document.createElement("div");
    const captured = new Set<number>();
    const capture = {
        set: jest.fn((id: number) => { captured.add(id); }),
        release: jest.fn((id: number) => { captured.delete(id); }),
    };
    (el as any).setPointerCapture = capture.set;
    (el as any).releasePointerCapture = capture.release;
    (el as any).hasPointerCapture = (id: number) => captured.has(id);

    const log: string[] = [];
    const moves: {delta: [number, number]; total: [number, number]; exceeded: boolean}[] = [];
    const drag = ADragInteraction.Create(el,
        () => { log.push("start"); },
        (event, interaction) => {
            log.push("move");
            moves.push({
                delta: [interaction.dragDelta.x, interaction.dragDelta.y],
                total: [interaction.dragTotal.x, interaction.dragTotal.y],
                exceeded: interaction.exceededClickSlop,
            });
        },
        () => { log.push("end"); });
    // Positions are measured relative to the owner's event target.
    drag.owner = {eventTarget: el} as any;
    drag.activate();
    return {el, drag, log, moves, capture};
}

describe("ADragInteraction movement fields", () => {
    test("dragDelta is per move, dragTotal is since the start, and the start position and button are recorded", () => {
        const {el, drag, moves} = makeDrag();
        fire(el, "pointerdown", {x: 10, y: 10, button: MouseButton.Left, buttons: 1});
        expect(drag.dragButton).toBe(MouseButton.Left);
        expect(drag.dragStartPosition!.x).toBeCloseTo(10);
        expect(drag.dragStartPosition!.y).toBeCloseTo(10);
        fire(el, "pointermove", {x: 15, y: 10, buttons: 1});
        fire(el, "pointermove", {x: 15, y: 12, buttons: 1});
        expect(moves[0].delta).toEqual([5, 0]);
        expect(moves[0].total).toEqual([5, 0]);
        expect(moves[1].delta).toEqual([0, 2]);
        expect(moves[1].total).toEqual([5, 2]);
    });

    test("exceededClickSlop turns on past clickSlopPixels, stays on, and resets at the next drag", () => {
        const {el, drag, moves} = makeDrag();
        fire(el, "pointerdown", {x: 0, y: 0, buttons: 1});
        fire(el, "pointermove", {x: 3, y: 0, buttons: 1});  // exactly the slop: not past it
        fire(el, "pointermove", {x: 4, y: 0, buttons: 1});  // past it
        fire(el, "pointermove", {x: 0, y: 0, buttons: 1});  // back to the start: still counts as a drag
        expect(moves.map(m => m.exceeded)).toEqual([false, true, true]);
        fire(el, "pointerup", {x: 0, y: 0});
        fire(el, "pointerdown", {x: 50, y: 50, buttons: 1});
        expect(drag.exceededClickSlop).toBe(false);
        expect(drag.dragTotal.x).toBe(0);
    });

    test("a right-button drag records MouseButton.Right", () => {
        const {el, drag, log} = makeDrag();
        fire(el, "pointerdown", {button: MouseButton.Right, buttons: 2});
        fire(el, "pointermove", {x: 5, buttons: 2});
        expect(drag.dragButton).toBe(MouseButton.Right);
        expect(log).toEqual(["start", "move"]);
    });
});

describe("ADragInteraction pointer capture", () => {
    test("captures the pointer at the start and releases it at the end", () => {
        const {el, capture} = makeDrag();
        fire(el, "pointerdown", {buttons: 1, pointerId: 7});
        expect(capture.set).toHaveBeenCalledWith(7);
        fire(el, "pointerup", {pointerId: 7});
        expect(capture.release).toHaveBeenCalledWith(7);
    });

    test("events without a pointerId don't try to capture", () => {
        const {el, capture} = makeDrag();
        fire(el, "pointerdown", {buttons: 1});
        expect(capture.set).not.toHaveBeenCalled();
    });

    test("a drag still works if setPointerCapture throws", () => {
        const {el, log} = makeDrag();
        (el as any).setPointerCapture = () => { throw new Error("InvalidStateError"); };
        fire(el, "pointerdown", {buttons: 1, pointerId: 1});
        fire(el, "pointermove", {x: 5, buttons: 1, pointerId: 1});
        fire(el, "pointerup", {pointerId: 1});
        expect(log).toEqual(["start", "move", "end"]);
    });
});

describe("ADragInteraction ending", () => {
    test("pointercancel ends the drag; later moves are ignored", () => {
        const {el, drag, log} = makeDrag();
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointercancel");
        fire(el, "pointermove", {x: 9, buttons: 1});
        expect(log).toEqual(["start", "end"]);
        expect(drag.isDragging).toBe(false);
    });

    test("lostpointercapture ends the drag, and a later pointerup doesn't end it again", () => {
        const {el, log} = makeDrag();
        fire(el, "pointerdown", {buttons: 1, pointerId: 3});
        fire(el, "lostpointercapture", {pointerId: 3});
        fire(el, "pointerup", {pointerId: 3});
        expect(log).toEqual(["start", "end"]);
    });

    test("losing capture because pointer lock engaged does not end the drag", () => {
        const {el, log} = makeDrag();
        fire(el, "pointerdown", {buttons: 1, pointerId: 3});
        // jsdom has no pointer lock; pretend the element just locked the pointer.
        Object.defineProperty(document, "pointerLockElement", {configurable: true, get: () => el});
        try {
            fire(el, "lostpointercapture", {pointerId: 3});
            fire(el, "pointermove", {x: 5, buttons: 1, pointerId: 3});
        } finally {
            delete (document as any).pointerLockElement;
        }
        fire(el, "pointerup", {pointerId: 3});
        expect(log).toEqual(["start", "move", "end"]);
    });

    test("the first button owns the drag: releasing it ends the drag even while another button is held", () => {
        const {el, log} = makeDrag();
        fire(el, "pointerdown", {button: MouseButton.Left, buttons: 1});
        fire(el, "pointermove", {x: 5, buttons: 1 | 2});  // right pressed too: still the same drag
        fire(el, "pointermove", {x: 6, buttons: 2});      // left released, right still held
        fire(el, "pointerup", {x: 6, button: MouseButton.Right, buttons: 0});
        expect(log).toEqual(["start", "move", "end"]);
    });

    test("a move with no buttons held ends the drag (a release that was never delivered)", () => {
        const {el, log} = makeDrag();
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointermove", {x: 5, buttons: 0});
        expect(log).toEqual(["start", "end"]);
    });

    test("the end callback runs with isDragging still true, and the drag is cleaned up even if it throws", () => {
        const el = document.createElement("div");
        let draggingDuringEnd: boolean | undefined;
        const drag = ADragInteraction.Create(el, undefined, undefined, (event, interaction) => {
            draggingDuringEnd = interaction.isDragging;
            throw new Error("boom");
        });
        drag.owner = {eventTarget: el} as any;
        drag.activate();
        fire(el, "pointerdown", {buttons: 1});
        // Call _endDrag directly: an exception thrown inside a DOM listener would fail the test as an uncaught error.
        expect(() => drag._endDrag(drag.dragStartEvent)).toThrow("boom");
        expect(draggingDuringEnd).toBe(true);
        expect(drag.isDragging).toBe(false);
    });
});

describe("ADragInteraction with several pointers", () => {
    test("another pointer is ignored while a drag is in progress", () => {
        const {el, log} = makeDrag();
        fire(el, "pointerdown", {buttons: 1, pointerId: 1});
        fire(el, "pointerdown", {buttons: 1, pointerId: 2});
        fire(el, "pointermove", {x: 5, buttons: 1, pointerId: 2});
        fire(el, "pointerup", {pointerId: 2});
        expect(log).toEqual(["start"]);
        fire(el, "pointerup", {pointerId: 1});
        expect(log).toEqual(["start", "end"]);
    });

    test("a second press from the same pointer ends the old drag before starting a new one", () => {
        const {el, log} = makeDrag();
        fire(el, "pointerdown", {buttons: 1, pointerId: 1});
        fire(el, "pointerdown", {buttons: 1, pointerId: 1});
        expect(log).toEqual(["start", "end", "start"]);
    });
});

describe("ADragInteraction switched off or rebuilt mid-drag", () => {
    test("deactivate abandons the drag without calling end, releases capture, and the next press works", () => {
        const {el, drag, log, capture} = makeDrag();
        fire(el, "pointerdown", {buttons: 1, pointerId: 4});
        drag.deactivate();
        expect(drag.isDragging).toBe(false);
        expect(capture.release).toHaveBeenCalledWith(4);
        fire(el, "pointermove", {x: 5, buttons: 1, pointerId: 4});
        expect(log).toEqual(["start"]);
        drag.activate();
        fire(el, "pointerdown", {buttons: 1, pointerId: 5});
        expect(log).toEqual(["start", "start"]);
    });

    test("changing a callback while active keeps presses working", () => {
        const {el, drag, log} = makeDrag();
        drag.setDragMoveCallback(() => { log.push("new move"); });
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointermove", {x: 5, buttons: 1});
        expect(log).toEqual(["start", "new move"]);
    });
});
