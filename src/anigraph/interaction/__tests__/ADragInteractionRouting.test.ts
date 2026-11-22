/**
 * Tests for `ADragInteractionBase.dragRouter`: per-press routes, ignored presses, the synthesized `click` (after the
 * end callback, only on a real release, only within the slop unless `clickAfterDrag`), and the deprecated
 * `AStaticClickInteraction` built on it. The no-router behavior is covered by `ADragInteractionLifecycle.test.ts`.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {MouseButton} from "../AInteraction";
import {ADragInteraction} from "../ADragInteraction";
import type {ADragPressRoute} from "../ADragInteraction";
import {AStaticClickInteraction} from "../AStaticClickInteraction";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** Dispatches a `MouseEvent` named like a pointer event on `el`. */
function fire(el: HTMLElement, type: string, p: {x?: number; button?: number; buttons?: number; pointerId?: number} = {}) {
    const event = new MouseEvent(type, {
        clientX: p.x ?? 0, clientY: 0, button: p.button ?? 0, buttons: p.buttons ?? 0, bubbles: true, cancelable: true,
    });
    if (p.pointerId !== undefined) {
        Object.defineProperty(event, "pointerId", {value: p.pointerId});
    }
    el.dispatchEvent(event);
}

/** An active drag interaction on a fresh `<div>` whose set callbacks log "generic-*". */
function makeDrag() {
    const el = document.createElement("div");
    const log: string[] = [];
    const drag = ADragInteraction.Create(el,
        () => { log.push("generic-start"); },
        () => { log.push("generic-move"); },
        () => { log.push("generic-end"); });
    drag.owner = {eventTarget: el} as any;
    drag.activate();
    return {el, drag, log};
}

/** A route whose callbacks log `prefix-*`. */
function loggingRoute(log: string[], prefix: string, extra: Partial<ADragPressRoute> = {}): ADragPressRoute {
    return {
        start: () => { log.push(`${prefix}-start`); },
        move: () => { log.push(`${prefix}-move`); },
        end: () => { log.push(`${prefix}-end`); },
        click: () => { log.push(`${prefix}-click`); },
        ...extra,
    };
}

describe("ADragInteraction dragRouter", () => {
    test("the route replaces the set callbacks, and its click fires after the end", () => {
        const {el, drag, log} = makeDrag();
        drag.dragRouter = () => loggingRoute(log, "r");
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointerup");
        expect(log).toEqual(["r-start", "r-end", "r-click"]);
    });

    test("no click after the pointer moved past the slop, unless clickAfterDrag", () => {
        const {el, drag, log} = makeDrag();
        drag.dragRouter = () => loggingRoute(log, "r");
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointermove", {x: 10, buttons: 1});
        fire(el, "pointerup", {x: 10});
        expect(log).toEqual(["r-start", "r-move", "r-end"]);

        log.length = 0;
        drag.dragRouter = () => loggingRoute(log, "r", {clickAfterDrag: true});
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointermove", {x: 10, buttons: 1});
        fire(el, "pointerup", {x: 10});
        expect(log).toEqual(["r-start", "r-move", "r-end", "r-click"]);
    });

    test("releasing the drag's own button mid-chord counts as a release (click fires)", () => {
        const {el, drag, log} = makeDrag();
        drag.dragRouter = () => loggingRoute(log, "r");
        fire(el, "pointerdown", {button: MouseButton.Left, buttons: 1});
        fire(el, "pointermove", {buttons: 2});   // left released while right is held
        expect(log).toEqual(["r-start", "r-end", "r-click"]);
    });

    test("cancel and a missed release end the drag without a click", () => {
        const {el, drag, log} = makeDrag();
        drag.dragRouter = () => loggingRoute(log, "r");
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointercancel");
        expect(log).toEqual(["r-start", "r-end"]);

        log.length = 0;
        fire(el, "pointerdown", {buttons: 1, pointerId: 1});
        fire(el, "pointerdown", {buttons: 1, pointerId: 1});   // the first release was missed
        expect(log).toEqual(["r-start", "r-end", "r-start"]);
    });

    test("no click if the end callback switches the interaction off (e.g. a mode change)", () => {
        const {el, drag, log} = makeDrag();
        drag.dragRouter = () => loggingRoute(log, "r", {end: () => { log.push("r-end"); drag.deactivate(); }});
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointerup");
        expect(log).toEqual(["r-start", "r-end"]);
    });

    test("a null route ignores the press: no callbacks and no drag", () => {
        const {el, drag, log} = makeDrag();
        drag.dragRouter = () => null;
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointermove", {x: 10, buttons: 1});
        fire(el, "pointerup", {x: 10});
        expect(log).toEqual([]);
        expect(drag.isDragging).toBe(false);
    });

    test("a route with only a click still tracks the press", () => {
        const {el, drag, log} = makeDrag();
        drag.dragRouter = () => ({click: () => { log.push("click"); }});
        fire(el, "pointerdown", {buttons: 1});
        expect(drag.isDragging).toBe(true);
        fire(el, "pointerup");
        expect(log).toEqual(["click"]);
    });

    test("the route is kept for the whole press, even if the router changes mid-drag", () => {
        const {el, drag, log} = makeDrag();
        drag.dragRouter = () => loggingRoute(log, "a");
        fire(el, "pointerdown", {buttons: 1});
        drag.dragRouter = () => loggingRoute(log, "b");
        fire(el, "pointermove", {x: 10, buttons: 1});
        fire(el, "pointerup", {x: 10});
        expect(log).toEqual(["a-start", "a-move", "a-end"]);
    });

    test("routedButton starts as the physical button and the router may change it", () => {
        const {el, drag} = makeDrag();
        fire(el, "pointerdown", {button: MouseButton.Middle, buttons: 4});
        fire(el, "pointerup", {button: MouseButton.Middle});
        expect(drag.routedButton).toBe(MouseButton.Middle);
        drag.dragRouter = (event, interaction) => { interaction.routedButton = MouseButton.Right; return {}; };
        fire(el, "pointerdown", {button: MouseButton.Left, buttons: 1});
        expect(drag.routedButton).toBe(MouseButton.Right);
        expect(drag.dragButton).toBe(MouseButton.Left);
    });
});

describe("AStaticClickInteraction (deprecated wrapper)", () => {
    test("clicks within dragAllowance, not beyond it", () => {
        const el = document.createElement("div");
        const clicks: number[] = [];
        const interaction = AStaticClickInteraction.Create(el, () => { clicks.push(1); });
        interaction.owner = {eventTarget: el} as any;
        interaction.activate();
        expect(interaction.dragAllowance).toBe(10);
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointermove", {x: 8, buttons: 1});
        fire(el, "pointerup", {x: 8});
        fire(el, "pointerdown", {buttons: 1});
        fire(el, "pointermove", {x: 12, buttons: 1});
        fire(el, "pointerup", {x: 12});
        expect(clicks).toEqual([1]);
    });
});
