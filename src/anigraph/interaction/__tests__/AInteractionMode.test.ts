/**
 * Tests for `AInteractionMode.addInteraction`: an interaction that already has an owner is rejected *before*
 * the mode touches it, so a failed add leaves nothing registered and the interaction's on/off state unchanged.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {AInteraction, AMockInteractionEvent} from "../AInteraction";
import {
    AInteractionMode,
    HasInteractionModeCallbacks,
    InteractionModeCallbackNames,
    SetInteractionCallbacks,
} from "../AInteractionMode";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

describe("AInteractionMode.addInteraction", () => {
    test("an interaction that already has an owner is not registered or toggled", () => {
        const mode = new AInteractionMode("TestMode");
        const interaction = new AInteraction(AMockInteractionEvent.GetMockElement());
        interaction.activate();
        interaction.owner = {} as any; // pretend another mode already owns it
        expect(() => mode.addInteraction(interaction)).toThrow("interaction already has owner");
        expect((mode as any).interactions).toHaveLength(0);
        // The mode is inactive, so a successful add would have deactivated the interaction.
        expect(interaction.active).toBe(true);
    });
});

describe("SetInteractionCallbacks", () => {
    test("copies every listed callback that is defined, and skips undefined ones", () => {
        const owner: HasInteractionModeCallbacks = {};
        const callbacks: any = {};
        for (const name of InteractionModeCallbackNames) {
            callbacks[name] = jest.fn();
        }
        callbacks.onClick = undefined;
        SetInteractionCallbacks(owner, callbacks, false);
        for (const name of InteractionModeCallbackNames) {
            expect((owner as any)[name]).toBe(name === "onClick" ? undefined : callbacks[name]);
        }
    });

    test("with bind, `this` inside a copied callback is the owner", () => {
        const owner: any = {};
        let seenThis: any;
        SetInteractionCallbacks(owner, {onKeyDown: function (this: any) { seenThis = this; }}, true);
        owner.onKeyDown();
        expect(seenThis).toBe(owner);
    });

    test("finds callbacks inherited from a class, not just own properties", () => {
        class Callbacks { onDragMove() { return "inherited"; } }
        const owner: any = {};
        SetInteractionCallbacks(owner, new Callbacks() as any, false);
        expect(owner.onDragMove()).toBe("inherited");
    });

    test("records callbacks supplied from outside, but not an object copying its own methods", () => {
        const mode = new AInteractionMode("TestMode");
        SetInteractionCallbacks(mode as any, mode as any, true);
        expect(mode._providedInteractionCallbacks.size).toBe(0);
        SetInteractionCallbacks(mode as any, {onClick: () => {}, onDragEnd: undefined}, false);
        expect(Array.from(mode._providedInteractionCallbacks)).toEqual(["onClick"]);
    });

    test("the names list has no duplicates", () => {
        expect(new Set(InteractionModeCallbackNames).size).toBe(InteractionModeCallbackNames.length);
    });
});
