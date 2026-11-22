/**
 * Tests for `ASceneInteractionMode.definesInteractionCallback`: a callback counts as defined if it was passed in
 * the callbacks object or a subclass overrides the method, but not if the mode only has the base class's
 * do-nothing default. The modes are built without an owner, so no DOM listeners are created.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../nodes/2d/mesh2d/AMeshModel2D";
import {ASceneInteractionMode} from "../ASceneInteractionMode";
import type {AInteractionEvent, ADragInteraction} from "../../../interaction";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** A subclass that overrides one callback. */
class DragOverridingMode extends ASceneInteractionMode {
    onDragStart(event: AInteractionEvent, interaction: ADragInteraction) {}
}

describe("ASceneInteractionMode.definesInteractionCallback", () => {
    test("a plain mode defines none of the callbacks", () => {
        const mode = new ASceneInteractionMode("Plain");
        expect(mode.definesInteractionCallback("onClick")).toBe(false);
        expect(mode.definesInteractionCallback("onDragStart")).toBe(false);
        expect(mode.definesInteractionCallback("afterActivate")).toBe(false);
    });

    test("callbacks passed to the constructor count as defined", () => {
        const mode = new ASceneInteractionMode("WithCallbacks", undefined, {onClick: () => {}});
        expect(mode.definesInteractionCallback("onClick")).toBe(true);
        expect(mode.definesInteractionCallback("onDragStart")).toBe(false);
    });

    test("a subclass override counts as defined; its other callbacks don't", () => {
        const mode = new DragOverridingMode("Override");
        expect(mode.definesInteractionCallback("onDragStart")).toBe(true);
        expect(mode.definesInteractionCallback("onDragMove")).toBe(false);
    });

    test("a subclass of a subclass inherits the override", () => {
        class Grandchild extends DragOverridingMode {}
        expect(new Grandchild("Grandchild").definesInteractionCallback("onDragStart")).toBe(true);
    });
});
