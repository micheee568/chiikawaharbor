/**
 * Tests for the scene model's camera dictionary and per-controller camera keys:
 * - `model.cameraModel` is the "MAIN" entry of `cameraModels`;
 * - `setCameraModel`/`getCameraModel` for other keys (non-main cameras go in a `CAMERAS` model graph);
 * - a controller's `cameraModel` follows its `getCameraKey()`;
 * - resizing one window resizes only that window's camera;
 * - a Two.js scene view follows its controller's camera, not `model.cameraModel`.
 *
 * Controllers are fake `this` objects run through the real `ASceneController` prototype getters (the technique
 * `ASceneController.test.ts` uses), since a real controller needs a rendering context.
 */
// Import order matters: see the note in RenderMatrix.test.ts.
import {AMeshModel2D} from "../nodes/2d/mesh2d/AMeshModel2D";
import {ASceneModel, SCENE_MODEL_CONSTANTS} from "../ASceneModel";
import {ASceneController} from "../ASceneController";
import {ACameraModel2D} from "../camera/ACameraModel2D";
import {ACameraModel3D} from "../camera/ACameraModel3D";
import {ACamera} from "../../math/camera/ACamera";
import {V2} from "../../math";
import {ATwoJSSceneView} from "../../rendering/twojs/ATwoJSSceneView";
import type {AppState} from "../../appstate";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** Minimal concrete scene model (every abstract hook is a no-op). */
class TestSceneModel extends ASceneModel {
    protected initScene(...args: any[]): void {}
    initAppState(appState: AppState): void {}
    initCamera(...args: any[]): void {}
    timeUpdate(...args: any[]): void {}
}

/** An orthographic 2D camera spanning [-1, 1] x [-1, 1] (explicit near/far, so no app state is needed). */
function orthoCamera(): ACameraModel2D {
    return new ACameraModel2D(ACamera.CreateOrthographic(-1, 1, -1, 1, 0.1, 10));
}

/** A fake controller: the real `ASceneController.cameraModel` getter on `{model, getCameraKey}`. */
function fakeController(model: ASceneModel, key?: string): any {
    const fake: any = Object.create(ASceneController.prototype);
    fake._model = model;
    if (key !== undefined) {
        fake.getCameraKey = () => key;
    }
    return fake;
}

/** A fake render context whose `getShape()` reports `width x height`. */
function fakeContext(width: number, height: number): any {
    return {getShape: () => V2(width, height)};
}

describe("the scene model's camera dictionary", () => {
    test("assigning model.cameraModel sets the MAIN entry", () => {
        const model = new TestSceneModel("scene");
        const camera = orthoCamera();
        model.cameraModel = camera;
        expect(model.getCameraModel(SCENE_MODEL_CONSTANTS.MAIN_CAMERA_KEY)).toBe(camera);
        expect(model.getCameraModel("MAIN")).toBe(camera);
        expect(model.cameraModels["MAIN"]).toBe(camera);
        expect(model.hasCameraModel("MAIN")).toBe(true);
    });

    test("cameraModel is undefined before initCamera, as before", () => {
        const model = new TestSceneModel("scene");
        expect(model.cameraModel).toBeUndefined();
    });

    test("getCameraModel throws a clear error for a missing key", () => {
        const model = new TestSceneModel("scene");
        expect(() => model.getCameraModel("PLAN")).toThrow(/no camera "PLAN"/);
    });

    test("setCameraModel puts a non-main camera that isn't in the scene into the CAMERAS graph", () => {
        const model = new TestSceneModel("scene");
        const plan = orthoCamera();
        model.setCameraModel("PLAN", plan);
        const camerasGraph = model.getModelGraph(SCENE_MODEL_CONSTANTS.CAMERAS_MODEL_GRAPH_KEY);
        expect(camerasGraph).toBeDefined();
        expect(plan.parent).toBe(camerasGraph);
        expect(model.getCameraModel("PLAN")).toBe(plan);
        // The main camera is untouched.
        expect(model.cameraModel).toBeUndefined();
    });

    test("setCameraModel leaves a camera that is already in the scene where it is", () => {
        const model = new TestSceneModel("scene");
        const drawn = orthoCamera();
        model.addNode(drawn);
        model.setCameraModel("OTHER", drawn);
        expect(drawn.parent).toBe(model.modelGraph);
        expect(model.getModelGraph(SCENE_MODEL_CONSTANTS.CAMERAS_MODEL_GRAPH_KEY)).toBeUndefined();
    });
});

describe("per-controller camera keys", () => {
    test("a controller's cameraModel follows getCameraKey (MAIN by default)", () => {
        const model = new TestSceneModel("scene");
        const main = orthoCamera();
        const plan = orthoCamera();
        model.cameraModel = main;
        model.setCameraModel("PLAN", plan);

        expect(fakeController(model).cameraModel).toBe(main);
        expect(fakeController(model, "PLAN").cameraModel).toBe(plan);
    });

    test("a missing non-main camera is undefined before the model is initialized (an early resize can ask)", () => {
        const model = new TestSceneModel("scene");
        expect(fakeController(model, "PLAN").cameraModel).toBeUndefined();
        // ...so an early resize does nothing instead of throwing.
        expect(() => model.onContextResize(fakeContext(100, 100), fakeController(model, "PLAN"))).not.toThrow();
    });

    test("after initialization, a controller with a non-main key throws if the model has no such camera", () => {
        const model = new TestSceneModel("scene");
        (model as any)._isInitialized = true;
        expect(() => fakeController(model, "PLAN").cameraModel).toThrow(/no camera "PLAN"/);
    });

    test("resizing one window resizes only that window's camera", () => {
        const model = new TestSceneModel("scene");
        const main = orthoCamera();
        const plan = orthoCamera();
        model.cameraModel = main;
        model.setCameraModel("PLAN", plan);
        const mainController = fakeController(model);
        const planController = fakeController(model, "PLAN");

        model.onContextResize(fakeContext(800, 400), mainController);
        expect(main.camera.aspect).toBeCloseTo(2, 10);
        expect(plan.camera.aspect).toBeCloseTo(1, 10);

        model.onContextResize(fakeContext(300, 600), planController);
        expect(plan.camera.aspect).toBeCloseTo(0.5, 10);
        expect(main.camera.aspect).toBeCloseTo(2, 10);
    });

    test("without a controller, onContextResize resizes the main camera (single-window scenes and old overrides)", () => {
        const model = new TestSceneModel("scene");
        const main = orthoCamera();
        model.cameraModel = main;
        model.onContextResize(fakeContext(600, 300));
        expect(main.camera.aspect).toBeCloseTo(2, 10);
    });
});

describe("ATwoJSSceneView follows its controller's camera", () => {
    test("panning the controller's camera moves the drawing; moving model.cameraModel does not", () => {
        const main = orthoCamera();
        const plan = orthoCamera();
        const controller: any = {model: {cameraModel: main}, cameraModel: plan, windowName: "planWindow"};
        const view = new ATwoJSSceneView(controller);

        plan.prsa.position = V2(10, 20);
        expect(view.twoGroup.translation.x).toBeCloseTo(-10, 10);
        expect(view.twoGroup.translation.y).toBeCloseTo(-20, 10);

        main.prsa.position = V2(-50, -50);
        expect(view.twoGroup.translation.x).toBeCloseTo(-10, 10);
        expect(view.twoGroup.translation.y).toBeCloseTo(-20, 10);
    });

    test("a perspective camera warns once and leaves the drawing untransformed", () => {
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        try {
            const perspective = new ACameraModel3D(ACamera.CreatePerspectiveFOV(Math.PI / 3, 1, 0.1, 10));
            const controller: any = {model: {}, cameraModel: perspective, windowName: "planWindow"};
            const view = new ATwoJSSceneView(controller);
            perspective.camera.zoom = 2; // a camera change re-syncs; it must not warn again
            expect(warnSpy).toHaveBeenCalledTimes(1);
            expect(String(warnSpy.mock.calls[0][0])).toContain("planWindow");
            expect(view.twoGroup.translation.x).toBe(0);
            expect(view.twoGroup.scale).toBe(1);
        } finally {
            warnSpy.mockRestore();
        }
    });
});
