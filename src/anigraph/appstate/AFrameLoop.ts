/**
 * @file Defines {@link AFrameLoop}, the app's single `requestAnimationFrame` loop. The app state owns one (see
 * `AAppState.frameLoop`); scene models and render windows register with it.
 *
 * This module is a leaf (it imports only the callback-switch base class), so render windows and scene models can
 * use it without import cycles.
 */
import {ACallbackSwitch} from "../base/aevents/ACallbackSwitch";

/** A per-frame callback. `owner` is whoever registered it (a scene model, a render window, ...). */
export type AFrameLoopCallback = () => void;

/** One registration: the owner, its callback, and an optional "should this run this frame?" test. */
interface AFrameLoopEntry {
    owner: any;
    callback: AFrameLoopCallback;
    shouldRun?: () => boolean;
}

/** Which of the two per-frame phases a registration belongs to. */
enum AFrameLoopPhase {
    MODEL = "model",
    RENDER = "render",
}

/**
 * The switch returned by `AFrameLoop.registerTimeUpdate`/`registerRenderUpdate`. `deactivate()` unregisters the
 * callback (and stops the loop if no render callback is left); `activate()` registers it again (at the end of its
 * phase's order).
 */
export class AFrameLoopCallbackSwitch extends ACallbackSwitch {
    protected _loop: AFrameLoop;
    protected _phase: AFrameLoopPhase;
    protected _entry: AFrameLoopEntry;

    constructor(loop: AFrameLoop, phase: AFrameLoopPhase, entry: AFrameLoopEntry) {
        super();
        this._loop = loop;
        this._phase = phase;
        this._entry = entry;
    }

    activate(): void {
        if (this.active) return;
        this._loop._addEntry(this._phase, this.handle, this._entry);
        this.active = true;
    }

    deactivate(): void {
        if (!this.active) return;
        this._loop._removeEntry(this._phase, this.handle);
        this.active = false;
    }
}

/**
 * The app's one animation-frame loop. Each frame has two phases, always in this order:
 *
 * 1. **Model phase.** Every registered model time-update callback runs once (see `registerTimeUpdate`). Each scene
 *    model registers `() => this.timeUpdate(this.clock.currentTime)`, so it steps on its own (pausable) clock.
 * 2. **Render phase.** Every registered render callback runs once, in registration order (see
 *    `registerRenderUpdate`). Each render window registers its one-frame `render()` when it starts rendering.
 *
 * So every model update finishes before any window draws, and a model shown in several windows steps exactly once
 * per frame.
 *
 * The loop runs while at least one render callback is registered, and stops when the last one is unregistered.
 *
 * **Errors.** Every callback runs even if an earlier one throws (as before, when each window had its own loop and
 * one window's error didn't stop another). After the frame, the first error is re-thrown so it still shows up as an
 * uncaught error (and in the dev overlay); later errors in the same frame are logged with `console.error`. The next
 * frame is scheduled before any callback runs, so an error doesn't stop the loop either.
 */
export class AFrameLoop {
    /** Model-phase registrations, by switch handle, in registration order. */
    protected _timeUpdates: Map<string, AFrameLoopEntry> = new Map();
    /** Render-phase registrations, by switch handle, in registration order. */
    protected _renderUpdates: Map<string, AFrameLoopEntry> = new Map();
    /** The pending `requestAnimationFrame` handle, or `undefined` when no frame is scheduled. */
    protected _rafHandle: number | undefined = undefined;
    /** True while the model phase is running (see `inModelPhase`). */
    protected _inModelPhase: boolean = false;

    /**
     * True while this loop is running its model phase. `ASceneModel` uses it to warn (once) when `timeUpdate` is
     * called from somewhere else, such as an old-style controller that still steps the model itself.
     */
    get inModelPhase(): boolean {
        return this._inModelPhase;
    }

    /** True while a next frame is scheduled (the loop is running). */
    get isRunning(): boolean {
        return this._rafHandle !== undefined;
    }

    /** The number of registered model-phase callbacks. */
    get numTimeUpdates(): number {
        return this._timeUpdates.size;
    }

    /** The number of registered render-phase callbacks. */
    get numRenderUpdates(): number {
        return this._renderUpdates.size;
    }

    /**
     * Registers a model-phase callback, run once per frame before any render callback.
     * @param owner whoever registers it (kept for debugging)
     * @param callback the per-frame update, e.g. `() => model.timeUpdate(model.clock.currentTime)`
     * @param shouldRun optional test checked each frame; the callback is skipped on frames where it returns false
     * (a scene model uses this to wait until a window that shows it is ready to draw)
     * @returns an active switch; `deactivate()` unregisters the callback
     */
    registerTimeUpdate(owner: any, callback: AFrameLoopCallback, shouldRun?: () => boolean): ACallbackSwitch {
        const s = new AFrameLoopCallbackSwitch(this, AFrameLoopPhase.MODEL, {owner, callback, shouldRun});
        s.activate();
        return s;
    }

    /**
     * Registers a render-phase callback, run once per frame after every model callback, in registration order.
     * Registering the first render callback starts the loop.
     * @param owner whoever registers it (a render window)
     * @param callback draws one frame
     * @returns an active switch; `deactivate()` unregisters the callback (and stops the loop if none are left)
     */
    registerRenderUpdate(owner: any, callback: AFrameLoopCallback): ACallbackSwitch {
        const s = new AFrameLoopCallbackSwitch(this, AFrameLoopPhase.RENDER, {owner, callback});
        s.activate();
        return s;
    }

    /** Adds a registration (used by the switches). Starts the loop when the first render callback arrives. */
    _addEntry(phase: AFrameLoopPhase, handle: string, entry: AFrameLoopEntry): void {
        this._mapForPhase(phase).set(handle, entry);
        this._updateRunning();
    }

    /** Removes a registration (used by the switches). Stops the loop when the last render callback leaves. */
    _removeEntry(phase: AFrameLoopPhase, handle: string): void {
        this._mapForPhase(phase).delete(handle);
        this._updateRunning();
    }

    protected _mapForPhase(phase: AFrameLoopPhase): Map<string, AFrameLoopEntry> {
        return phase === AFrameLoopPhase.MODEL ? this._timeUpdates : this._renderUpdates;
    }

    /** Schedules a frame if render callbacks exist and none is scheduled; cancels the pending frame if none exist. */
    protected _updateRunning(): void {
        if (this._renderUpdates.size > 0) {
            if (this._rafHandle === undefined) {
                this._rafHandle = requestAnimationFrame(() => this._tick());
            }
        } else if (this._rafHandle !== undefined) {
            cancelAnimationFrame(this._rafHandle);
            this._rafHandle = undefined;
        }
    }

    /** One animation frame: schedules the next one (if anything is still registered), then runs the frame. */
    protected _tick(): void {
        this._rafHandle = undefined;
        this._updateRunning();
        this.runFrame();
    }

    /**
     * Runs one frame's two phases immediately: every model callback, then every render callback. The loop calls this
     * from `requestAnimationFrame`; tests can call it directly.
     */
    runFrame(): void {
        const errors: any[] = [];
        // Copy the lists, so callbacks that register or unregister don't change this frame's iteration.
        const timeEntries = Array.from(this._timeUpdates.values());
        const renderEntries = Array.from(this._renderUpdates.values());
        this._inModelPhase = true;
        try {
            for (const entry of timeEntries) {
                AFrameLoop._runEntry(entry, errors);
            }
        } finally {
            this._inModelPhase = false;
        }
        for (const entry of renderEntries) {
            AFrameLoop._runEntry(entry, errors);
        }
        if (errors.length > 0) {
            for (const e of errors.slice(1)) {
                console.error("AFrameLoop: another error in the same frame:", e);
            }
            throw errors[0];
        }
    }

    /** Runs one registration's callback (if its `shouldRun` allows), collecting any error instead of throwing. */
    protected static _runEntry(entry: AFrameLoopEntry, errors: any[]): void {
        try {
            if (entry.shouldRun === undefined || entry.shouldRun()) {
                entry.callback();
            }
        } catch (e) {
            errors.push(e);
        }
    }
}
