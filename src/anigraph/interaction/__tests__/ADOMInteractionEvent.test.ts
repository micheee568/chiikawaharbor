/**
 * Tests that `ADOMInteractionEvent`'s position getters work when the owner's event target is an SVG element.
 * An `<svg>` is an `Element` but not an `HTMLElement`, so every getter must check for `Element`.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {ADOMInteractionEvent, AInteraction, AMockInteractionEvent, MouseButton, MouseButtonBit} from "../AInteraction";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

function makeSVGEvent() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    // A 200x100 box at the page origin, so the expected coordinates are easy to work out.
    svg.getBoundingClientRect = () => ({left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100} as any);
    const interaction = new AInteraction(AMockInteractionEvent.GetMockElement());
    interaction.owner = {eventTarget: svg} as any;
    return new ADOMInteractionEvent({clientX: 150, clientY: 25} as any, interaction);
}

describe("ADOMInteractionEvent with an SVG event target", () => {
    test("positionInContext gives pixel coordinates", () => {
        const p = makeSVGEvent().positionInContext;
        expect(p).not.toBeNull();
        expect(p!.x).toBeCloseTo(150);
        expect(p!.y).toBeCloseTo(25);
    });

    test("cursorPositionCenterOrigin gives coordinates (not null)", () => {
        const p = makeSVGEvent().cursorPositionCenterOrigin;
        expect(p).not.toBeNull();
        expect(p!.x).toBeCloseTo(50);  // 150 - 100
        expect(p!.y).toBeCloseTo(25);  // 50 - 25 (y up)
    });

    test("ndcCursor gives coordinates (not null)", () => {
        const p = makeSVGEvent().ndcCursor;
        expect(p).not.toBeNull();
        expect(p!.x).toBeCloseTo(0.5);
        expect(p!.y).toBeCloseTo(0.5);
    });
});

/** Wraps a fake raw DOM event in an `ADOMInteractionEvent`. */
function wrap(raw: any) {
    return new ADOMInteractionEvent(raw, new AInteraction(AMockInteractionEvent.GetMockElement()));
}

describe("ADOMInteractionEvent button, modifier and pointer-type getters", () => {
    test("button and the isXButton helpers follow the DOM button", () => {
        const e = wrap({button: MouseButton.Middle, buttons: 4});
        expect(e.button).toBe(MouseButton.Middle);
        expect(e.isMiddleButton).toBe(true);
        expect(e.isLeftButton).toBe(false);
        expect(e.isRightButton).toBe(false);
        expect(e.buttons).toBe(4);
    });

    test("a pointer move with no button change (button -1) has no button", () => {
        const e = wrap({button: -1, buttons: 1});
        expect(e.button).toBeUndefined();
        expect(e.isLeftButton).toBe(false);
        expect(e.buttons).toBe(1);
    });

    test("events without button fields (e.g. keys) have no button and no held buttons", () => {
        const e = wrap({key: "a"});
        expect(e.button).toBeUndefined();
        expect(e.buttons).toBe(0);
        expect(e.pointerType).toBeUndefined();
    });

    test("metaKey and pointerType are read from the DOM event", () => {
        expect(wrap({metaKey: true}).metaKey).toBe(true);
        expect(wrap({}).metaKey).toBe(false);
        expect(wrap({pointerType: "pen"}).pointerType).toBe("pen");
        expect(wrap({pointerType: "something-else"}).pointerType).toBeUndefined();
    });

    test("MouseButtonBit maps buttons to the DOM's bitmask (which swaps Middle and Right)", () => {
        expect(MouseButtonBit(MouseButton.Left)).toBe(1);
        expect(MouseButtonBit(MouseButton.Right)).toBe(2);
        expect(MouseButtonBit(MouseButton.Middle)).toBe(4);
        expect(MouseButtonBit(undefined)).toBe(0);
    });
});
