/**
 * Tests for the app state's global interaction modes and keyboard dispatcher:
 * - choosing a mode name activates it in every controller that defines it, and the default mode in the others;
 * - the dropdown's options are the union of the controllers' selectable names, without the hidden default mode;
 * - a controller that defines the active mode later (e.g. a window that initializes later) switches to it;
 * - `controller.setCurrentInteractionMode(name)` goes through the app state, so all windows agree;
 * - key-down goes only to the active window; key-up reaches every controller that saw the key-down;
 *   `receivesGlobalKeys` modes hear keys from any window; `preventDefault` on a copy reaches the original.
 *
 * The controllers are real `ASceneController`s (a minimal concrete subclass with stub backend methods), each with a fake
 * render window whose container is a detached `div`, so the real interaction-mode and keyboard code runs.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {AppState} from "../AppState";
import {SetAppState} from "../AAppState";
import {ASceneController} from "../../scene/ASceneController";
import {ASceneInteractionMode} from "../../scene/interactionmodes/ASceneInteractionMode";
import {ADefaultSceneInteractionMode} from "../../scene/interactionmodes/ADefaultSceneInteractionMode";
import {BasicInteractionModes} from "../../interaction";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** A concrete scene controller with no backend: just enough for interaction modes and keyboard routing. */
class TestController extends (ASceneController as any) {
    get contextType(): any { return "TEST"; }
    get mainSceneView(): any { return undefined; }
    get view(): any { return undefined; }
    getSceneView(): any { return undefined; }
    createSceneView(): any { return undefined; }
    mapOverSceneViews(): void {}
    initViewSubscriptions(): void {}
    async initRendering(): Promise<void> {}
    initModelViewSpecs(): void {}
    onAnimationFrameCallback(): void {}
    initInteractions(): void {}
    getNodeViewAtCursor(): any { return []; }
    getGroupViewClass(): any { return undefined; }
}

/** A mode that records the keys it hears. */
class KeyRecordingMode extends ASceneInteractionMode {
    heard: string[] = [];
    onKeyDown(event: any): void { this.heard.push("down:" + event.DOMEvent.key); }
    onKeyUp(event: any): void { this.heard.push("up:" + event.DOMEvent.key); }
}

const appState = new AppState({} as any);
SetAppState(appState);

/** Makes a controller for window `name`, registers it as that window, and installs its real default mode. */
function makeWindow(name: string): any {
    const controller: any = new (TestController as any)({});
    controller.windowName = name;
    const container = document.createElement("div");
    controller.setRenderWindow({container, context: {domElement: container}} as any);
    controller._installDefaultInteractionMode();
    appState.renderWindows[name] = {sceneController: controller} as any;
    return controller;
}

/** Defines a key-recording mode named `name` on `controller` and returns it. */
function defineMode(controller: any, name: string, guiSelectable: boolean = true): KeyRecordingMode {
    const mode = new KeyRecordingMode(name, controller);
    mode.isGUISelectable = guiSelectable;
    controller.defineInteractionMode(name, mode);
    return mode;
}

/** Sends a document-level key event through the app state's dispatcher (as the real document listener does). */
function key(type: "keydown" | "keyup", k: string): KeyboardEvent {
    const e = new KeyboardEvent(type, {key: k, code: "Key" + k.toUpperCase(), cancelable: true});
    appState.dispatchKeyEvent(e);
    return e;
}

beforeEach(() => {
    for (const name in appState.renderWindows) {
        appState.unregisterAllInteractionModeNames(appState.renderWindows[name].sceneController);
        delete appState.renderWindows[name];
    }
    appState.activeRenderWindowName = undefined;
    appState.activeInteractionModeName = undefined;
});

describe("global named interaction modes", () => {
    test("choosing a name only one window defines activates it there and the default mode in the other", () => {
        const main = makeWindow("mainWindow");
        const plan = makeWindow("planWindow");
        defineMode(main, "Debug");
        defineMode(main, "Edit");
        defineMode(plan, "Edit");

        appState.setActiveInteractionMode("Edit");
        expect(main.currentInteractionModeName).toBe("Edit");
        expect(plan.currentInteractionModeName).toBe("Edit");

        appState.setActiveInteractionMode("Debug");
        expect(main.currentInteractionModeName).toBe("Debug");
        expect(plan.currentInteractionModeName).toBe(BasicInteractionModes.default);
        expect(plan.interactionMode.active).toBe(true);
    });

    test("the dropdown options are the union of selectable names, without the default mode", () => {
        const main = makeWindow("mainWindow");
        const plan = makeWindow("planWindow");
        defineMode(main, "Debug");
        defineMode(main, "Edit");
        defineMode(plan, "Edit");
        defineMode(plan, "Hidden", false);
        expect(appState.getGUISelectableInteractionModeNames()).toEqual(["Debug", "Edit"]);
        // The installed default mode is hidden.
        expect(main.interactionModes[BasicInteractionModes.default].isGUISelectable).toBe(false);
    });

    test("names disappear when no controller defines them", () => {
        const main = makeWindow("mainWindow");
        defineMode(main, "Temp");
        expect(appState.interactionModeNames).toContain("Temp");
        main.clearInteractionMode("Temp");
        expect(appState.interactionModeNames).not.toContain("Temp");
    });

    test("a window that defines the active mode later switches to it", () => {
        const main = makeWindow("mainWindow");
        defineMode(main, "Edit");
        appState.setActiveInteractionMode("Edit");
        const late = makeWindow("planWindow");
        expect(late.currentInteractionModeName).toBe(BasicInteractionModes.default);
        defineMode(late, "Edit");
        expect(late.currentInteractionModeName).toBe("Edit");
    });

    test("controller.setCurrentInteractionMode(name) goes through the app state; with no name it resets just that window", () => {
        const main = makeWindow("mainWindow");
        const plan = makeWindow("planWindow");
        defineMode(main, "Edit");
        defineMode(plan, "Edit");
        plan.setCurrentInteractionMode("Edit");
        expect(appState.activeInteractionModeName).toBe("Edit");
        expect(main.currentInteractionModeName).toBe("Edit");

        plan.setCurrentInteractionMode();
        expect(plan.currentInteractionModeName).toBe(BasicInteractionModes.default);
        expect(main.currentInteractionModeName).toBe("Edit");
    });
});

describe("keyboard dispatcher", () => {
    function setup() {
        const main = makeWindow("mainWindow");
        const plan = makeWindow("planWindow");
        const mainEdit = defineMode(main, "Edit");
        const planEdit = defineMode(plan, "Edit");
        appState.setActiveInteractionMode("Edit");
        return {main, plan, mainEdit, planEdit};
    }

    test("with no active window yet, keys go to the main window", () => {
        const {mainEdit, planEdit} = setup();
        key("keydown", "a");
        key("keyup", "a");
        expect(mainEdit.heard).toEqual(["down:a", "up:a"]);
        expect(planEdit.heard).toEqual([]);
    });

    test("key-down goes only to the active (hovered) window", () => {
        const {mainEdit, planEdit} = setup();
        appState.setActiveRenderWindow("planWindow");
        key("keydown", "r");
        expect(planEdit.heard).toEqual(["down:r"]);
        expect(mainEdit.heard).toEqual([]);
        expect(planEdit.getKeyDownState()["r"]).toBe(true);
    });

    test("key-up reaches every controller that saw the key-down, even after the pointer moves away", () => {
        const {mainEdit, planEdit} = setup();
        appState.setActiveRenderWindow("planWindow");
        key("keydown", "w");
        appState.setActiveRenderWindow("mainWindow");
        key("keyup", "w");
        expect(planEdit.heard).toEqual(["down:w", "up:w"]);
        expect(mainEdit.heard).toEqual([]);
        expect(planEdit.getKeyDownState()["w"]).toBe(false);
    });

    test("a mode with receivesGlobalKeys hears keys from any window", () => {
        const {mainEdit, planEdit} = setup();
        mainEdit.receivesGlobalKeys = true;
        appState.setActiveRenderWindow("planWindow");
        key("keydown", "p");
        key("keyup", "p");
        expect(planEdit.heard).toEqual(["down:p", "up:p"]);
        expect(mainEdit.heard).toEqual(["down:p", "up:p"]);
    });

    test("preventDefault on a copy prevents the original's default action", () => {
        class PreventingMode extends ASceneInteractionMode {
            onKeyDown(event: any): void { event.DOMEvent.preventDefault(); }
        }
        const main = makeWindow("mainWindow");
        main.defineInteractionMode("Edit", new PreventingMode("Edit", main));
        appState.setActiveInteractionMode("Edit");
        const e = key("keydown", "Backspace");
        expect(e.defaultPrevented).toBe(true);
        const untouched = key("keyup", "Backspace");
        expect(untouched.defaultPrevented).toBe(false);
    });

    test("the built-in default mode receives keys routed to its window", () => {
        // A subclass of the real default mode class, so its own keyboard binding (to the controller's target) is tested.
        class RecordingDefault extends ADefaultSceneInteractionMode {
            heard: string[] = [];
            onKeyDown(event: any): void { this.heard.push(event.DOMEvent.key); }
        }
        const controller: any = new (TestController as any)({});
        controller.windowName = "mainWindow";
        const container = document.createElement("div");
        controller.setRenderWindow({container, context: {domElement: container}} as any);
        controller.createDefaultInteractionMode = () => new RecordingDefault(controller);
        controller._installDefaultInteractionMode();
        appState.renderWindows["mainWindow"] = {sceneController: controller} as any;

        key("keydown", "z");
        const defaultMode = controller.interactionModes[BasicInteractionModes.default] as RecordingDefault;
        expect(controller.currentInteractionModeName).toBe(BasicInteractionModes.default);
        expect(defaultMode.heard).toEqual(["z"]);
        expect(defaultMode.isGUISelectable).toBe(false);
    });
});
