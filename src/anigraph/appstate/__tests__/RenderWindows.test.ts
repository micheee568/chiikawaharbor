/**
 * Tests for the multi-window wiring in `AppState`: `addRenderWindow` picks the backend from the controller class's
 * static `contextType`, controllers are named after their window (`windowName`, `isMainWindow`), the main window's
 * name in `AppStateEnums` matches the controller default, and runtime window layouts (`setRenderWindowLayout`,
 * `getRenderWindowLayout`, `addRenderWindowLayoutListener`) merge and notify as documented.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {AppState, AppStateEnums} from "../AppState";
import {ASceneController, ContextType} from "../../scene/ASceneController";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** A stand-in controller class: records the model it was built with and accepts a render window. */
function makeFakeControllerClass(contextType?: ContextType): any {
    class FakeController {
        static contextType = contextType;
        windowName: string = ASceneController.MAIN_WINDOW_NAME;
        renderWindow: any = undefined;
        model: any;
        constructor(model: any) { this.model = model; }
        setRenderWindow(w: any) { this.renderWindow = w; }
    }
    return FakeController;
}

describe("AppState.addRenderWindow", () => {
    test("dispatches on the controller class's static contextType", () => {
        const appState = new AppState({} as any);
        const gl = jest.spyOn(appState, "createRenderWindow").mockImplementation(() => ({} as any));
        const two = jest.spyOn(appState, "createTwoRenderWindow").mockImplementation(() => ({} as any));

        const TwoClass = makeFakeControllerClass(ContextType.TWOJS);
        const GLClass = makeFakeControllerClass(ContextType.THREEJS);
        const NoTypeClass = makeFakeControllerClass(undefined);
        appState.addRenderWindow("plan", TwoClass);
        appState.addRenderWindow(AppStateEnums.MAIN_RENDER_WINDOW, GLClass);
        appState.addRenderWindow("other", NoTypeClass);

        expect(two).toHaveBeenCalledWith("plan", TwoClass);
        expect(gl).toHaveBeenCalledWith(AppStateEnums.MAIN_RENDER_WINDOW, GLClass);
        // A class that doesn't say defaults to Three.js, as MainApp's single-window path does.
        expect(gl).toHaveBeenCalledWith("other", NoTypeClass);
    });

    test("createTwoRenderWindow names the controller after its window before the window is attached", () => {
        const appState = new AppState({} as any);
        const ControllerClass = makeFakeControllerClass(ContextType.TWOJS);
        const namesSeenBySetRenderWindow: string[] = [];
        const originalSet = ControllerClass.prototype.setRenderWindow;
        ControllerClass.prototype.setRenderWindow = function (this: any, w: any) {
            namesSeenBySetRenderWindow.push(this.windowName);
            originalSet.call(this, w);
        };

        const window = appState.addRenderWindow("planWindow", ControllerClass);

        expect(window.sceneController.windowName).toBe("planWindow");
        expect(namesSeenBySetRenderWindow).toEqual(["planWindow"]);
        expect(appState.getRenderWindow("planWindow")).toBe(window);
    });
});

describe("window names", () => {
    test("the main window's name matches the controller default", () => {
        expect(ASceneController.MAIN_WINDOW_NAME).toBe(AppStateEnums.MAIN_RENDER_WINDOW);
    });

    test("isMainWindow follows windowName", () => {
        const fake: any = Object.create(ASceneController.prototype);
        fake.windowName = AppStateEnums.MAIN_RENDER_WINDOW;
        expect(fake.isMainWindow).toBe(true);
        fake.windowName = "planWindow";
        expect(fake.isMainWindow).toBe(false);
    });
});

describe("AppState render window layouts", () => {
    test("a window has no layout until one is set", () => {
        const appState = new AppState({} as any);
        expect(appState.getRenderWindowLayout("planWindow")).toBeUndefined();
    });

    test("setRenderWindowLayout merges into the current layout and returns a new object", () => {
        const appState = new AppState({} as any);
        appState.setRenderWindowLayout("planWindow", {colSpan: 6, aspect: 1});
        const before = appState.getRenderWindowLayout("planWindow");
        appState.setRenderWindowLayout("planWindow", {aspect: 2});
        const after = appState.getRenderWindowLayout("planWindow");
        expect(after).toEqual({colSpan: 6, aspect: 2});
        expect(after).not.toBe(before);
        // Fields given as undefined keep their current values.
        appState.setRenderWindowLayout("planWindow", {colSpan: undefined, aspect: 3});
        expect(appState.getRenderWindowLayout("planWindow")).toEqual({colSpan: 6, aspect: 3});
    });

    test("listeners hear real changes only, with the window's name and new layout", () => {
        const appState = new AppState({} as any);
        const calls: any[] = [];
        const listener = appState.addRenderWindowLayoutListener((name, layout) => calls.push([name, layout]));
        appState.setRenderWindowLayout("mainWindow", {colSpan: 12, aspect: 2});
        appState.setRenderWindowLayout("mainWindow", {colSpan: 12});   // no change: no call
        appState.setRenderWindowLayout("mainWindow", {colSpan: 6});
        expect(calls).toEqual([
            ["mainWindow", {colSpan: 12, aspect: 2}],
            ["mainWindow", {colSpan: 6, aspect: 2}],
        ]);
        listener.deactivate();
        appState.setRenderWindowLayout("mainWindow", {aspect: 1});
        expect(calls.length).toBe(2);
    });

    test("order merges like the other fields, and an order-only change notifies", () => {
        const appState = new AppState({} as any);
        appState.setRenderWindowLayout("w", {colSpan: 6, aspect: 1});
        let count = 0;
        appState.addRenderWindowLayoutListener(() => count++);
        appState.setRenderWindowLayout("w", {order: 2});
        expect(appState.getRenderWindowLayout("w")).toEqual({colSpan: 6, aspect: 1, order: 2});
        expect(count).toBe(1);
        appState.setRenderWindowLayout("w", {order: 2});
        expect(count).toBe(1);
    });

    test("setting an empty starting layout still records the window (and notifies once)", () => {
        const appState = new AppState({} as any);
        let count = 0;
        appState.addRenderWindowLayoutListener(() => count++);
        appState.setRenderWindowLayout("w", {});
        expect(appState.getRenderWindowLayout("w")).toEqual({});
        expect(count).toBe(1);
        appState.setRenderWindowLayout("w", {});
        expect(count).toBe(1);
    });
});
