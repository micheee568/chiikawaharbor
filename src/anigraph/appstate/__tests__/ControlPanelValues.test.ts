/**
 * Tests for pushing values into the control panel (leva) store and for `addControlPanelListener`:
 * - `updateControlPanelValue` / `setControlPanelStateValue` push a color as `RGBuintAfloat`, not as a raw
 *   AniGraph `Color` (which would corrupt leva's swatch).
 * - `addControlPanelListener` callbacks receive the app state.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {AAppState} from "../AAppState";
import {Color} from "../../math/Color";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

class TestAppState extends AAppState {}

/** A stand-in for leva's store that records every value pushed into it. */
function makeStore() {
    const pushed: {[path: string]: any} = {};
    return {pushed, setValueAtPath(path: string, value: any) { pushed[path] = value; }};
}

describe("AAppState: color values pushed to the control panel", () => {
    test("setControlPanelStateValue pushes RGBuintAfloat for a Color", () => {
        const appState = new TestAppState();
        appState.addColorControl("Tint", Color.FromString("#ff0000"));
        const store = makeStore();
        appState._setControlPanelStore(store);
        const blue = Color.FromString("#0000ff");
        appState.setControlPanelStateValue("Tint", blue);
        expect(store.pushed["Tint"]).not.toBeInstanceOf(Color);
        expect(store.pushed["Tint"]).toEqual(blue.RGBuintAfloat);
        expect(appState.getState("Tint")).toBeInstanceOf(Color); // state still holds a Color (a valtio proxy of it)
    });

    test("updateControlPanelValue pushes RGBuintAfloat for a Color", () => {
        const appState = new TestAppState();
        appState.addColorControl("Tint", Color.FromString("#ff0000"));
        const store = makeStore();
        appState._setControlPanelStore(store);
        const green = Color.FromString("#00ff00");
        appState.setState("Tint", green);
        appState.updateControlPanelValue("Tint");
        expect(store.pushed["Tint"]).toEqual(green.RGBuintAfloat);
    });

    test("non-color values are pushed unchanged", () => {
        const appState = new TestAppState();
        appState.addSliderControl("Speed", 1, 0, 10, 0.1);
        const store = makeStore();
        appState._setControlPanelStore(store);
        appState.setControlPanelStateValue("Speed", 3);
        expect(store.pushed["Speed"]).toBe(3);
    });
});

describe("AAppState.addControlPanelListener", () => {
    test("the callback receives the app state", () => {
        const appState = new TestAppState();
        const received: any[] = [];
        appState.addControlPanelListener((a) => { received.push(a); });
        appState.updateControlPanel();
        expect(received).toEqual([appState]);
    });
});

describe("AAppState.setSelectionControlOptionsAndValue", () => {
    /** Queued requestAnimationFrame callbacks; `runFrame()` runs the ones queued so far. */
    let frames: FrameRequestCallback[] = [];
    const runFrame = () => { const f = frames; frames = []; f.forEach((cb) => cb(0)); };
    let originalRAF: typeof requestAnimationFrame;
    beforeEach(() => {
        frames = [];
        originalRAF = (global as any).requestAnimationFrame;
        (global as any).requestAnimationFrame = (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; };
    });
    afterEach(() => { (global as any).requestAnimationFrame = originalRAF; });

    /** A leva-store stand-in whose dropdown options (what `getInput(path).settings.values` reports) the test controls. */
    function makeSelectStore(values: any[]) {
        const store = {
            values,
            setValueAtPath: jest.fn(),
            getInput(_path: string) { return {settings: {values: store.values}}; },
        };
        return store;
    }

    test("updates state and notifies listeners right away", () => {
        const appState = new TestAppState();
        appState.setSelectionControl("Image", "a", ["a"]);
        const seen: any[] = [];
        appState.addStateValueListener("Image", (v: any) => seen.push(v));
        appState.setSelectionControlOptionsAndValue("Image", "b", ["a", "b"]);
        expect(appState.getState("Image")).toBe("b");
        expect(seen).toEqual(["b"]);
    });

    test("waits for the panel to list the new option before pushing it", () => {
        const appState = new TestAppState();
        appState.setSelectionControl("Image", "a", ["a"]);
        const store = makeSelectStore(["a"]);
        appState._setControlPanelStore(store);

        appState.setSelectionControlOptionsAndValue("Image", "b", ["a", "b"]);
        expect(store.setValueAtPath).not.toHaveBeenCalled();

        store.values = ["a", "b"]; // the panel re-rendered with the new options
        runFrame();
        expect(store.setValueAtPath).toHaveBeenCalledTimes(1);
        expect(store.setValueAtPath).toHaveBeenCalledWith("Image", "b", false);
        runFrame();
        expect(store.setValueAtPath).toHaveBeenCalledTimes(1);
    });

    test("while the push is pending, a stale value from the panel doesn't overwrite the new selection", () => {
        const appState = new TestAppState();
        appState.setSelectionControl("Image", "a", ["a"]);
        appState._setControlPanelStore(makeSelectStore(["a"]));
        const seen: any[] = [];
        appState.addStateValueListener("Image", (v: any) => seen.push(v));

        appState.setSelectionControlOptionsAndValue("Image", "b", ["a", "b"]);
        appState.GUIControlSpecs["Image"].onChange("a"); // leva re-reports the old selection
        expect(appState.getState("Image")).toBe("b");
        expect(seen).toEqual(["b"]);
    });

    test("gives up with a warning after maxFrames, and the panel can change the value again", () => {
        const appState = new TestAppState();
        appState.setSelectionControl("Image", "a", ["a"]);
        const store = makeSelectStore(["a"]);
        appState._setControlPanelStore(store);
        const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

        appState.setSelectionControlOptionsAndValue("Image", "b", ["a", "b"], 2);
        runFrame(); runFrame(); runFrame();
        expect(warn).toHaveBeenCalledTimes(1);
        expect(store.setValueAtPath).not.toHaveBeenCalled();
        warn.mockRestore();

        appState.GUIControlSpecs["Image"].onChange("a");
        expect(appState.getState("Image")).toBe("a");
    });
});
