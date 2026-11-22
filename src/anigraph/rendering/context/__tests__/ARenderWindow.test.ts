/**
 * Tests for the members both backends share through the `ARenderWindow` base: `isRendering`,
 * `startRendering`/`stopRendering` (which join and leave the app state's frame loop; see also
 * `appstate/__tests__/FrameLoop.test.ts`), `aspect`, and `_registerResizeListener` (which each backend's constructor
 * calls).
 *
 * `ARenderWindow` is abstract and its `isRendering` field is an `@AObjectState` (backed by a `valtio` proxy on
 * `this.state`, set up by the real `AObject` constructor). These tests build a fake instance via
 * `Object.create(ARenderWindow.prototype)` (the same technique `ASceneView.test.ts` uses for another abstract
 * class with several backend-specific members) with a plain object standing in for `state` -- sufficient for the
 * decorator's own `get`/`set` (`this.state[key]`), without needing a real `valtio` proxy or the rest of `AObject`'s
 * construction.
 */
import {ARenderWindow, ReleaseFocusedControl} from "../ARenderWindow";

function fakeRenderWindow(overrides: any = {}): any {
    return Object.assign(Object.create(ARenderWindow.prototype), {state: {}, ...overrides});
}

describe("ARenderWindow.startRendering / stopRendering", () => {
    // No app state is installed in this file, so there is no frame loop to join. (Joining the loop is tested in
    // appstate/__tests__/FrameLoop.test.ts.)
    test("without an app state, startRendering sets isRendering, warns, and draws nothing", () => {
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        try {
            const calls: number[] = [];
            const w = fakeRenderWindow({render: () => calls.push(1)});

            w.startRendering();

            expect(w.isRendering).toBe(true);
            // render() is no longer called directly: the frame loop calls it once per frame.
            expect(calls).toEqual([]);
            expect(warnSpy).toHaveBeenCalledTimes(1);
        } finally {
            warnSpy.mockRestore();
        }
    });

    test("startRendering is a no-op if already rendering", () => {
        const calls: number[] = [];
        const w = fakeRenderWindow({render: () => calls.push(1)});
        w.isRendering = true;

        w.startRendering();

        expect(calls).toEqual([]);
    });

    test("stopRendering sets isRendering to false", () => {
        const w = fakeRenderWindow();
        w.isRendering = true;

        w.stopRendering();

        expect(w.isRendering).toBe(false);
    });
});

describe("ARenderWindow.aspect", () => {
    test("returns 1 when no container has been set yet", () => {
        const w = fakeRenderWindow();
        expect(w.aspect).toBe(1);
    });

    test("returns the container's clientWidth/clientHeight ratio once one is set", () => {
        const w = fakeRenderWindow({_container: {clientWidth: 800, clientHeight: 400}});
        expect(w.aspect).toBe(2);
    });
});

describe("ARenderWindow._registerResizeListener", () => {
    test("notifies sceneController.onWindowResize(self) on a window resize event", () => {
        const calls: any[] = [];
        const w = fakeRenderWindow({_sceneController: {onWindowResize: (rw: any) => calls.push(rw)}});

        w._registerResizeListener();
        window.dispatchEvent(new Event("resize"));

        expect(calls).toEqual([w]);
    });
});

describe("ReleaseFocusedControl (render windows release a focused control-panel widget on pointerdown)", () => {
    function setup() {
        document.body.innerHTML = "";
        const panel = document.createElement("div");
        const select = document.createElement("select");
        select.appendChild(new Option("A", "a"));
        select.appendChild(new Option("B", "b"));
        panel.appendChild(select);
        const container = document.createElement("div");
        const inner = document.createElement("input");
        container.appendChild(inner);
        document.body.append(panel, container);
        return {select, container, inner};
    }

    test("blurs a focused dropdown outside the window, so letter keys no longer change its selection", () => {
        const {select, container} = setup();
        select.focus();
        expect(document.activeElement).toBe(select);
        expect(ReleaseFocusedControl(container)).toBe(true);
        expect(document.activeElement).not.toBe(select);
    });

    test("leaves a control inside the window focused, and does nothing when nothing is focused", () => {
        const {container, inner} = setup();
        inner.focus();
        expect(ReleaseFocusedControl(container)).toBe(false);
        expect(document.activeElement).toBe(inner);
        inner.blur();
        expect(ReleaseFocusedControl(container)).toBe(false);
    });

    test("a pointerdown on a registered window's container releases the focus", () => {
        const {select, container} = setup();
        const w = fakeRenderWindow();
        w._registerActiveWindowListeners(container);
        select.focus();
        container.dispatchEvent(new Event("pointerdown"));
        expect(document.activeElement).not.toBe(select);
    });
});
