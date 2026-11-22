/**
 * Tests for re-registering control paths in a real leva store (the "stale value" bug: leva kept the previous
 * target's value at a reused path and wrote it into the new target).
 *
 * The rule `RenewStore` must provide: **a control's value belongs to the target it writes to**, identified by
 * the leva spec's `onChange` (`AControlSpecGroup` gives each `(group, name)` one stable forwarder).
 * - A **new target** (different `onChange`) at an existing path starts from its spec's `value` and settings.
 *   The previous target's `onChange` is never called with the new value, and the new one is never called with
 *   the previous target's value.
 * - The **same target** re-registered keeps its current value (including user edits); new settings apply and
 *   the kept value is clamped into a new range, or replaced by the spec's value if no longer valid.
 * - Values pushed with `setControlPanelStateValue` win, even in the same tick as a re-registration.
 *
 * These render `RenewStore` (not `ControlPanel`), so no `LevaPanel` UI is mounted; leva's store and
 * `useControls` are real.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {AAppState} from "../../appstate/AAppState";
import React from "react";
import {act, render} from "@testing-library/react";
import {button, folder} from "leva";
import {RenewStore} from "../ControlPanel";
import {GUISpecs} from "../../controlpanel/GUISpecs";
import {AControlSpecGroup} from "../../controlpanel/AControlSpecGroup";
import {Color} from "../../math/Color";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

class TestAppState extends AAppState {}

type Store = ReturnType<typeof import("leva").useCreateStore>;

/** Renders `RenewStore` with `specs` and returns the store it created plus a `rerender` that swaps the specs. */
function mount(specs: { [k: string]: any }) {
    let store: Store | undefined;
    const setStore = (s: Store) => { store = s; };
    const result = render(<RenewStore controlSpecs={specs} setStore={setStore}/>);
    if (!store) {
        throw new Error("RenewStore did not hand over its store");
    }
    return {
        store: store as Store,
        rerender(next: { [k: string]: any }) {
            result.rerender(<RenewStore controlSpecs={next} setStore={setStore}/>);
        },
        unmount: result.unmount,
    };
}

/** A user edit in the panel: leva writes the value with `fromPanel = true`, which reaches the subscribed `onChange`. */
function userSets(store: Store, path: string, value: any) {
    act(() => { store.setValueAtPath(path, value, true); });
}

/**
 * A recording `onChange`: `calls` holds `[value, initial]` for every call. `initial` is `undefined` when the
 * recorder is wrapped by a `GUISpecs` builder, which forwards only the value.
 */
function recorder() {
    const calls: Array<[any, boolean | undefined]> = [];
    const fn = (v: any, _path?: string, ctx?: { initial: boolean }) => { calls.push([v, ctx?.initial]); };
    return {fn, calls, values: () => calls.map((c) => c[0])};
}

/** A slider spec like the ones `GUISpecs`/`AControlSpecGroup` build: a fresh object with its own `onChange`. */
function slider(value: number, onChange: (...a: any[]) => void, min = 0, max = 10) {
    return {value, min, max, step: 0.1, onChange};
}

describe("RenewStore: a new target at an existing path starts from its own value", () => {
    test("per-selection folder: same keys, new onChange target and value -> new target gets its own value", () => {
        const a = recorder();
        const {store, rerender} = mount({"Selected Object": folder({Direction: slider(1, a.fn)})});
        expect(store.get("Selected Object.Direction")).toBe(1);
        userSets(store, "Selected Object.Direction", 5);
        expect(a.values()).toEqual([1, 5]);

        const b = recorder();
        rerender({"Selected Object": folder({Direction: slider(2, b.fn)})});

        expect(store.get("Selected Object.Direction")).toBe(2);
        expect(b.calls).toEqual([[2, true]]);
        expect(a.values()).toEqual([1, 5]); // the previous object is never written to
    });

    test("A -> different schema -> A's paths with a new spec (paths absent in between)", () => {
        const a = recorder();
        const {store, rerender} = mount({Sel: folder({Power: slider(1, a.fn)})});
        userSets(store, "Sel.Power", 7);

        const lens = recorder();
        rerender({Sel: folder({Focal: slider(3, lens.fn)})});
        expect(store.get("Sel.Focal")).toBe(3);

        const c = recorder();
        rerender({Sel: folder({Power: slider(2, c.fn)})});
        expect(store.get("Sel.Power")).toBe(2);
        expect(c.calls).toEqual([[2, true]]);
        expect(a.values()).toEqual([1, 7]);
    });

    test("a new target with a smaller range starts from its own value and range", () => {
        const first = recorder();
        const {store, rerender} = mount({Progress: slider(8, first.fn, 0, 10)});
        userSets(store, "Progress", 9);

        const second = recorder();
        rerender({Progress: slider(4, second.fn, 0, 5)});
        expect(store.get("Progress")).toBe(4);
        expect(second.values()).toEqual([4]);
        expect((store.getInput("Progress") as any).settings.max).toBe(5);
    });

    test("a new target with a wider range and a value outside the old range is not clamped to the old range", () => {
        const first = recorder();
        const {store, rerender} = mount({t: slider(5, first.fn, 0, 10)});

        const second = recorder();
        rerender({t: slider(15, second.fn, 0, 20)});
        expect(store.get("t")).toBe(15);
        expect(second.values()).toEqual([15]);
    });

    test("color leaf takes the new spec's color", () => {
        const a = recorder();
        const red = Color.FromString("#ff0000");
        const {store, rerender} = mount({Tint: GUISpecs.ColorControl(a.fn as any, red)});
        userSets(store, "Tint", Color.FromString("#00ff00").RGBuintAfloat);

        const b = recorder();
        const blue = Color.FromString("#0000ff");
        rerender({Tint: GUISpecs.ColorControl(b.fn as any, blue)});
        expect(store.get("Tint")).toEqual(blue.RGBuintAfloat);
        expect(b.calls.length).toBe(1);
        expect((b.calls[0][0] as Color).RGBuintAfloat).toEqual(blue.RGBuintAfloat);
    });

    test("nested folder paths are reset", () => {
        const a = recorder();
        const {store, rerender} = mount({Outer: folder({Inner: folder({x: slider(1, a.fn)})})});
        userSets(store, "Outer.Inner.x", 6);

        const b = recorder();
        rerender({Outer: folder({Inner: folder({x: slider(2, b.fn)})})});
        expect(store.get("Outer.Inner.x")).toBe(2);
        expect(b.values()).toEqual([2]);
    });

    test("selection control: a new value that only exists in the new options is accepted", () => {
        const a = recorder();
        const {store, rerender} = mount({Mode: {value: "a", options: ["a", "b"], onChange: a.fn}});
        userSets(store, "Mode", "b");

        const b = recorder();
        rerender({Mode: {value: "z", options: ["y", "z"], onChange: b.fn}});
        expect(store.get("Mode")).toBe("z");
        expect(b.values()).toEqual(["z"]);
    });

});

describe("RenewStore: the same target re-registered keeps its value", () => {
    test("a different spec value is ignored (the value belongs to the target)", () => {
        const shared = recorder();
        const {store, rerender} = mount({x: slider(1, shared.fn)});
        userSets(store, "x", 5);
        rerender({x: slider(2, shared.fn)});
        expect(store.get("x")).toBe(5);
        expect(shared.values()[shared.values().length - 1]).toBe(5);
    });

    test("a shrunk range clamps the kept value", () => {
        const shared = recorder();
        const {store, rerender} = mount({Progress: slider(8, shared.fn, 0, 10)});
        userSets(store, "Progress", 9);
        rerender({Progress: slider(8, shared.fn, 0, 5)});
        expect(store.get("Progress")).toBe(5);
        expect((store.getInput("Progress") as any).settings.max).toBe(5);
        expect(shared.values()[shared.values().length - 1]).toBe(5);
    });

    test("a widened range keeps the value", () => {
        const shared = recorder();
        const {store, rerender} = mount({t: slider(5, shared.fn, 0, 10)});
        userSets(store, "t", 7);
        rerender({t: slider(5, shared.fn, 0, 20)});
        expect(store.get("t")).toBe(7);
        expect((store.getInput("t") as any).settings.max).toBe(20);
    });

    test("a kept selection that is no longer an option falls back to the spec's value", () => {
        const shared = recorder();
        const {store, rerender} = mount({Mode: {value: "a", options: ["a", "b"], onChange: shared.fn}});
        userSets(store, "Mode", "b");
        rerender({Mode: {value: "a", options: ["a", "c"], onChange: shared.fn}});
        expect(store.get("Mode")).toBe("a");
    });

    test("a kept selection that is still an option stays selected when options change", () => {
        const shared = recorder();
        const {store, rerender} = mount({Mode: {value: "a", options: ["a", "b"], onChange: shared.fn}});
        userSets(store, "Mode", "b");
        rerender({Mode: {value: "a", options: ["a", "b", "c"], onChange: shared.fn}});
        expect(store.get("Mode")).toBe("b");
    });

    test("raw-value leaves (no onChange, so no target) keep their stored value", () => {
        const {store, rerender} = mount({Speed: 3});
        userSets(store, "Speed", 6);
        rerender({Speed: 4});
        expect(store.get("Speed")).toBe(6);
    });
});

describe("RenewStore: re-rendering with the same spec objects keeps user edits", () => {
    test("same leaf object in a new schema object (another control added) keeps the edited value", () => {
        const a = recorder();
        const leaf = slider(1, a.fn);
        const {store, rerender} = mount({Speed: leaf});
        userSets(store, "Speed", 7);

        const other = recorder();
        rerender({Speed: leaf, Other: slider(0, other.fn)});
        expect(store.get("Speed")).toBe(7);
        expect(a.values()).toEqual([1, 7, 7]); // leva's re-registration calls onChange(initial) with the kept value
    });

    test("same leaf object inside a re-built folder keeps the edited value", () => {
        const a = recorder();
        const leaf = slider(1, a.fn);
        const {store, rerender} = mount({F: folder({x: leaf})});
        userSets(store, "F.x", 7);
        rerender({F: folder({x: leaf}, {collapsed: false})});
        expect(store.get("F.x")).toBe(7);
        expect(a.values().includes(1)).toBe(true);
        expect(a.values()[a.values().length - 1]).toBe(7);
    });

    test("an identical schema re-render changes nothing", () => {
        const a = recorder();
        const specs = {Speed: slider(1, a.fn)};
        const {store, rerender} = mount(specs);
        userSets(store, "Speed", 7);
        rerender(specs);
        rerender({...specs});
        expect(store.get("Speed")).toBe(7);
        expect(a.values()).toEqual([1, 7]);
    });

    test("an unchanged raw-value leaf keeps the edited value", () => {
        const {store, rerender} = mount({Speed: 3});
        userSets(store, "Speed", 6);
        rerender({Speed: 3, Other: 1});
        expect(store.get("Speed")).toBe(6);
    });
});

describe("RenewStore: buttons", () => {
    test("a re-registered button is skipped by the reset and calls its new callback", () => {
        let clicked = "";
        const a = recorder();
        const {store, rerender} = mount({Go: button(() => { clicked = "first"; }), x: slider(1, a.fn)});
        const b = recorder();
        rerender({Go: button(() => { clicked = "second"; }), x: slider(2, b.fn)});
        const input = store.getInput("Go") as any;
        expect(input).toBeDefined();
        input.onClick(store.get);
        expect(clicked).toBe("second");
        expect(store.get("x")).toBe(2);
    });
});

describe("RenewStore with a real AAppState (specs built by AControlSpecGroup)", () => {
    test("adding a different control keeps a user-edited root slider, in the store and in stateValues", () => {
        const app = new TestAppState();
        app.addSliderControl("Speed", 1, 0, 10, 0.1);
        const {store, rerender} = mount(app.GUIControlSpecs);
        app._setControlPanelStore(store);
        userSets(store, "Speed", 7);
        expect(app.getState("Speed")).toBe(7);

        app.addSliderControl("Other", 0, 0, 1, 0.1);
        rerender(app.GUIControlSpecs);
        expect(store.get("Speed")).toBe(7);
        expect(app.getState("Speed")).toBe(7);
        expect(store.get("Other")).toBe(0);
    });

    test("re-adding the same name keeps the live value (initialValue only matters the first time)", () => {
        const app = new TestAppState();
        app.addSliderControl("Speed", 1, 0, 10, 0.1);
        const {store, rerender} = mount(app.GUIControlSpecs);
        app._setControlPanelStore(store);
        userSets(store, "Speed", 7);

        app.addSliderControl("Speed", 1, 0, 20, 0.1); // ReferenceScenes-style: a constant initialValue, new range
        rerender(app.GUIControlSpecs);
        expect(store.get("Speed")).toBe(7);
        expect(app.getState("Speed")).toBe(7);
    });

    test("re-adding the same name with a smaller range clamps the live value, in the store and in stateValues", () => {
        const app = new TestAppState();
        app.addSliderControl("Progress", 8, 0, 10, 0.1);
        const {store, rerender} = mount(app.GUIControlSpecs);
        app._setControlPanelStore(store);
        userSets(store, "Progress", 9);

        app.addSliderControl("Progress", 4, 0, 5, 0.1);
        rerender(app.GUIControlSpecs);
        expect(store.get("Progress")).toBe(5);
        expect(app.getState("Progress")).toBe(5);
    });

    test("TriDemo pattern: re-register, then setControlPanelStateValue in the same tick -> the pushed value wins", () => {
        const app = new TestAppState();
        app.addSliderControl("Progress", 8, 0, 10, 0.1);
        const {store, rerender} = mount(app.GUIControlSpecs);
        app._setControlPanelStore(store);
        userSets(store, "Progress", 9);

        act(() => {
            app.addSliderControl("Progress", 5, 0, 5, 0.1); // the old value, clamped
            app.setControlPanelStateValue("Progress", 0);
        });
        rerender(app.GUIControlSpecs);
        expect(store.get("Progress")).toBe(0);
        expect(app.getState("Progress")).toBe(0);
    });

    test("per-object groups (no key tricks): selecting B after editing A shows B's own value", () => {
        // One AControlSpecGroup per object, like a model's getInstanceControlSpecGroup(), nested under the same
        // folder name each time. Each group's onChange writes into its own object.
        const objects: { [id: string]: { power: number } } = {A: {power: 1}, B: {power: 2}};
        const groupFor = (id: string) => {
            const g = new AControlSpecGroup("Selected Object", {addNameToKeys: false});
            g.addSliderControl("Power", objects[id].power, (v) => { objects[id].power = v; }, 0, 10, 0.1);
            return g;
        };
        const app = new TestAppState();
        app.addControlSpecGroup("Selected Object", groupFor("A"), false);
        const {store, rerender} = mount(app.GUIControlSpecs);
        app._setControlPanelStore(store);
        userSets(store, "Selected Object.Power", 5);
        expect(objects.A.power).toBe(5);

        app.addControlSpecGroup("Selected Object", groupFor("B"), false);
        rerender(app.GUIControlSpecs);
        expect(store.get("Selected Object.Power")).toBe(2);
        expect(objects.B.power).toBe(2);
        expect(objects.A.power).toBe(5);

        app.addControlSpecGroup("Selected Object", groupFor("A"), false);
        rerender(app.GUIControlSpecs);
        expect(store.get("Selected Object.Power")).toBe(5);
        expect(objects.B.power).toBe(2);
    });
});

describe("RenewStore: folders re-added from a plain spec dict", () => {
    test("addControlSpecGroup(name, dict) builds a new child group each call, so its controls start from the dict's values", () => {
        // Current behavior, documented in AAppState.addControlSpecGroup: each call
        // wraps the dict in a NEW AControlSpecGroup (new forwarders = a new target), even when the dict's specs
        // are CreateControlPanel*Spec controls for root state names. Re-register the folder only with current
        // values (or build it once and push values with setControlPanelStateValue).
        const app = new TestAppState();
        app.addControlSpecGroup("F", {X: app.CreateControlPanelSliderSpec("X", 1, 0, 10, 0.1)}, false);
        const {store, rerender} = mount(app.GUIControlSpecs);
        app._setControlPanelStore(store);
        userSets(store, "F.X", 7);
        expect(app.getState("X")).toBe(7);

        app.addControlSpecGroup("F", {X: app.CreateControlPanelSliderSpec("X", 1, 0, 20, 0.1)}, false);
        rerender(app.GUIControlSpecs);
        expect(store.get("F.X")).toBe(1);
        expect(app.getState("X")).toBe(1);
    });
});

describe("RenewStore: the documented gap (a stable onChange that looks up its target when called)", () => {
    test("counts as the same target, so the previous target's value is kept", () => {
        const shared = recorder();
        const {store, rerender} = mount({x: {value: 1, onChange: shared.fn}});
        userSets(store, "x", 5);
        rerender({x: {value: 3, onChange: shared.fn}});
        expect(store.get("x")).toBe(5);
    });
});
