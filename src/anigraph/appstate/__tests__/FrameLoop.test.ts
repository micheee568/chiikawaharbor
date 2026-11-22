/**
 * Tests for the app state's frame loop (`AFrameLoop`): one `requestAnimationFrame` loop
 * that runs every model time update, then every window render, each frame.
 *
 * `requestAnimationFrame` is replaced with a fake queue, so each test advances frames by hand (`step()`). Render
 * windows are fake instances built on the real `ARenderWindow` prototype (as in `ARenderWindow.test.ts`), so
 * `startRendering`/`stopRendering` are the real methods.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {AppState} from "../AppState";
import {SetAppState} from "../AAppState";
import {AFrameLoop} from "../AFrameLoop";
import {ARenderWindow} from "../../rendering/context/ARenderWindow";
import {ASceneModel} from "../../scene/ASceneModel";
import type {AppState as AppStateType} from "../AppState";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

// ── Fake requestAnimationFrame ────────────────────────────────────────────────────────────────────────────────────
let rafQueue: Map<number, FrameRequestCallback>;
let nextRafHandle: number;
const realRAF = (global as any).requestAnimationFrame;
const realCAF = (global as any).cancelAnimationFrame;
beforeEach(() => {
    rafQueue = new Map();
    nextRafHandle = 1;
    (global as any).requestAnimationFrame = (cb: FrameRequestCallback) => {
        const h = nextRafHandle++;
        rafQueue.set(h, cb);
        return h;
    };
    (global as any).cancelAnimationFrame = (h: number) => { rafQueue.delete(h); };
});
afterEach(() => {
    (global as any).requestAnimationFrame = realRAF;
    (global as any).cancelAnimationFrame = realCAF;
});

/** Runs every callback queued for the current frame (as the browser would), returning how many ran. */
function step(): number {
    const callbacks = Array.from(rafQueue.values());
    rafQueue.clear();
    for (const cb of callbacks) cb(0);
    return callbacks.length;
}

/** A minimal concrete scene model whose `timeUpdate` records the time it was given. */
class RecordingSceneModel extends ASceneModel {
    times: number[] = [];
    protected initScene(...args: any[]): void {}
    initAppState(appState: AppStateType): void {}
    initCamera(...args: any[]): void {}
    timeUpdate(t: number): void { this.times.push(t); }
}

/** A fake render window (real `ARenderWindow` methods) whose controller shows `model` and is ready to draw. */
function fakeWindow(model: ASceneModel, log: string[], name: string): any {
    return Object.assign(Object.create(ARenderWindow.prototype), {
        state: {},
        _sceneController: {model, isInitialized: true, isReadyToRender: true},
        render: () => log.push(`render:${name}`),
    });
}

describe("AFrameLoop (standalone)", () => {
    test("runs every model callback before any render callback, in registration order", () => {
        const loop = new AFrameLoop();
        const log: string[] = [];
        loop.registerRenderUpdate("w1", () => log.push("render1"));
        loop.registerTimeUpdate("m1", () => log.push("model1"));
        loop.registerRenderUpdate("w2", () => log.push("render2"));
        loop.registerTimeUpdate("m2", () => log.push("model2"));

        expect(step()).toBe(1);

        expect(log).toEqual(["model1", "model2", "render1", "render2"]);
    });

    test("runs only while a render callback is registered", () => {
        const loop = new AFrameLoop();
        const modelOnly = loop.registerTimeUpdate("m", () => {});
        expect(loop.isRunning).toBe(false);

        const r1 = loop.registerRenderUpdate("w1", () => {});
        const r2 = loop.registerRenderUpdate("w2", () => {});
        expect(loop.isRunning).toBe(true);
        step();
        expect(loop.isRunning).toBe(true); // rescheduled

        r1.deactivate();
        expect(loop.isRunning).toBe(true);
        r2.deactivate();
        expect(loop.isRunning).toBe(false);
        expect(step()).toBe(0); // the pending frame was cancelled
        modelOnly.deactivate();
    });

    test("skips a model callback on frames where its shouldRun test fails", () => {
        const loop = new AFrameLoop();
        let ready = false;
        let steps = 0;
        loop.registerTimeUpdate("m", () => steps++, () => ready);
        loop.registerRenderUpdate("w", () => {});
        step();
        expect(steps).toBe(0);
        ready = true;
        step();
        expect(steps).toBe(1);
    });

    test("an error in one callback doesn't stop the others or the loop; it is re-thrown after the frame", () => {
        const loop = new AFrameLoop();
        const log: string[] = [];
        loop.registerTimeUpdate("m", () => { throw new Error("model boom"); });
        loop.registerRenderUpdate("w1", () => log.push("render1"));

        expect(() => loop.runFrame()).toThrow("model boom");
        expect(log).toEqual(["render1"]);
        expect(loop.inModelPhase).toBe(false);
        expect(loop.isRunning).toBe(true);
    });

    test("inModelPhase is true only while model callbacks run", () => {
        const loop = new AFrameLoop();
        const seen: boolean[] = [];
        loop.registerTimeUpdate("m", () => seen.push(loop.inModelPhase));
        loop.registerRenderUpdate("w", () => seen.push(loop.inModelPhase));
        loop.runFrame();
        expect(seen).toEqual([true, false]);
    });
});

describe("frame loop with the app state, scene models and render windows", () => {
    // One app state for this file (the app-state singleton can only be set once per module registry).
    const sceneModel = new RecordingSceneModel("scene");
    const appState = new AppState(sceneModel);
    SetAppState(appState);

    afterEach(() => {
        // Leave no windows registered between tests.
        for (const name in appState.renderWindows) {
            appState.renderWindows[name].stopRendering();
            delete appState.renderWindows[name];
        }
        sceneModel.times = [];
    });

    test("a model shown in two windows steps once per frame, before either window draws", () => {
        const log: string[] = [];
        const origTimeUpdate = sceneModel.timeUpdate;
        (sceneModel as any)._registerWithFrameLoop();
        const w1 = fakeWindow(sceneModel, log, "main");
        const w2 = fakeWindow(sceneModel, log, "plan");
        appState.renderWindows["mainWindow"] = w1;
        appState.renderWindows["planWindow"] = w2;
        w1.startRendering();
        w2.startRendering();

        step();
        step();

        expect(sceneModel.times).toHaveLength(2);
        // Within each frame the model steps before both renders (checked via a combined log).
        const combined: string[] = [];
        sceneModel.times = [];
        log.length = 0;
        const spy = jest.spyOn(sceneModel, "timeUpdate" as any).mockImplementation(() => { combined.push("model"); });
        const w1Render = w1.render;
        w1.render = () => combined.push("render:main");
        w2.render = () => combined.push("render:plan");
        step();
        expect(combined).toEqual(["model", "render:main", "render:plan"]);
        spy.mockRestore();
        w1.render = w1Render;
        expect(sceneModel.timeUpdate).toBe(origTimeUpdate);
    });

    test("a model receives its own clock's currentTime", () => {
        (sceneModel as any)._registerWithFrameLoop(); // no-op if already registered
        const w = fakeWindow(sceneModel, [], "main");
        appState.renderWindows["mainWindow"] = w;
        w.startRendering();
        const clockSpy = jest.spyOn(sceneModel.clock, "currentTime", "get").mockReturnValue(12.5);
        try {
            step();
        } finally {
            clockSpy.mockRestore();
        }
        expect(sceneModel.times).toEqual([12.5]);
    });

    test("the model doesn't step until a window showing it is rendering and ready", () => {
        (sceneModel as any)._registerWithFrameLoop();
        const log: string[] = [];
        const w = fakeWindow(sceneModel, log, "main");
        w._sceneController.isReadyToRender = false;
        appState.renderWindows["mainWindow"] = w;
        w.startRendering();

        step();
        expect(sceneModel.times).toEqual([]);
        expect(log).toEqual(["render:main"]);

        w._sceneController.isReadyToRender = true;
        step();
        expect(sceneModel.times).toHaveLength(1);
    });

    test("stopRendering removes a window, and the loop stops when none remain", () => {
        const log: string[] = [];
        const w1 = fakeWindow(sceneModel, log, "main");
        const w2 = fakeWindow(sceneModel, log, "plan");
        appState.renderWindows["mainWindow"] = w1;
        appState.renderWindows["planWindow"] = w2;
        w1.startRendering();
        w2.startRendering();
        step();
        expect(log).toEqual(["render:main", "render:plan"]);

        w1.stopRendering();
        log.length = 0;
        step();
        expect(log).toEqual(["render:plan"]);

        w2.stopRendering();
        expect(appState.frameLoop.isRunning).toBe(false);
        expect(step()).toBe(0);
        expect(w2.isRendering).toBe(false);
    });

    test("calling model.timeUpdate outside the frame loop warns once", () => {
        (sceneModel as any)._registerWithFrameLoop();
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        try {
            sceneModel.timeUpdate(1);
            sceneModel.timeUpdate(2);
            expect(warnSpy).toHaveBeenCalledTimes(1);
            expect(String(warnSpy.mock.calls[0][0])).toContain("outside the app state's frame loop");
            // Calls from inside the model phase don't warn.
            warnSpy.mockClear();
            (sceneModel as any)._warnedTimeUpdateOutsideFrameLoop = false;
            const w = fakeWindow(sceneModel, [], "main");
            appState.renderWindows["mainWindow"] = w;
            w.startRendering();
            step();
            expect(warnSpy).not.toHaveBeenCalled();
        } finally {
            warnSpy.mockRestore();
        }
    });
});
