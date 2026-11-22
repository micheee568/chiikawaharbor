/**
 * Tests for members every backend shares through the `ASceneController` base: `getWorldCoordinatesOfCursorEvent`
 * (used by `ASceneController2D`), `initSceneViews` (opt-in model-graph registration: the main graph by default,
 * others through `registerModelGraphs` overrides, each turned into a scene view by the backend's `createSceneView`),
 * and `addModelViewSpec` (forwarding to every scene view or a named one, and defaulting to the group view).
 *
 * `ASceneController` is abstract with a heavy constructor (rendering context, interaction-mode map, ...), so
 * these call the real prototype methods against a minimal fake `this` shaped only with what each method actually
 * reads -- the same technique `ARenderPass.test.ts` uses for `render()`'s controller mock.
 */
import {ASceneController} from "../ASceneController";

describe("ASceneController.getWorldCoordinatesOfCursorEvent", () => {
    function call(fakeThis: any, event: any) {
        return ASceneController.prototype.getWorldCoordinatesOfCursorEvent.call(fakeThis, event);
    }

    test("returns cameraModel.ndcToWorld(event.ndcCursor) when the event has a cursor position", () => {
        const worldPoint = {x: 3, y: 4};
        const ndcToWorld = jest.fn(() => worldPoint);
        const fakeThis = {cameraModel: {ndcToWorld}}; // the controller's own camera (see `ASceneController.cameraModel`)
        const event = {ndcCursor: {x: 0.5, y: -0.5}};

        const result = call(fakeThis, event);

        expect(result).toBe(worldPoint);
        expect(ndcToWorld).toHaveBeenCalledWith(event.ndcCursor);
    });

    test("returns undefined, and never calls ndcToWorld, when the event has no cursor position", () => {
        const ndcToWorld = jest.fn();
        const fakeThis = {cameraModel: {ndcToWorld}}; // the controller's own camera (see `ASceneController.cameraModel`)
        const event = {ndcCursor: null};

        expect(call(fakeThis, event)).toBeUndefined();
        expect(ndcToWorld).not.toHaveBeenCalled();
    });
});

describe("ASceneController.initSceneViews (opt-in model-graph registration)", () => {
    /**
     * A fake controller on the real prototype (so `registerModelGraphs`/`registerModelGraph` are the real methods)
     * whose `createSceneView` records its calls. `graphs` is the scene model's graphs by name.
     */
    function fakeController(graphs: {[name: string]: any}, calls: [string, any][]): any {
        const fake: any = Object.create(ASceneController.prototype);
        fake._registeredModelGraphNames = [];
        fake.windowName = "testWindow";
        fake._model = {modelGraphs: graphs, getModelGraph: (name: string) => graphs[name]};
        fake.createSceneView = (name: string, graph: any) => calls.push([name, graph]);
        return fake;
    }

    test("by default only the main graph gets a scene view, even if the model has others", () => {
        const calls: [string, any][] = [];
        const fake = fakeController({MAIN_MODEL_GRAPH: "mainGraph", HUD: "hudGraph", CAMERAS: "cameras"}, calls);

        fake.initSceneViews();

        expect(calls).toEqual([["MAIN_MODEL_GRAPH", "mainGraph"]]);
        expect(fake.registeredModelGraphNames).toEqual(["MAIN_MODEL_GRAPH"]);
    });

    test("an override of registerModelGraphs can add other graphs", () => {
        const calls: [string, any][] = [];
        const fake = fakeController({MAIN_MODEL_GRAPH: "mainGraph", HUD: "hudGraph"}, calls);
        fake.registerModelGraphs = function (this: any) {
            ASceneController.prototype.registerModelGraphs.call(this);
            this.registerModelGraph("HUD");
        };

        fake.initSceneViews();

        expect(calls).toEqual([["MAIN_MODEL_GRAPH", "mainGraph"], ["HUD", "hudGraph"]]);
    });

    test("not registering the main graph throws a clear error naming the window", () => {
        const fake = fakeController({MAIN_MODEL_GRAPH: "mainGraph", HUD: "hudGraph"}, []);
        fake.registerModelGraphs = function (this: any) { this.registerModelGraph("HUD"); };

        expect(() => fake.initSceneViews()).toThrow(/testWindow.*must register the main model graph/);
    });

    test("registering a graph the model doesn't have, or one twice, throws", () => {
        const fake = fakeController({MAIN_MODEL_GRAPH: "mainGraph"}, []);
        expect(() => fake.registerModelGraph("NOPE")).toThrow(/no\s+such graph/);
        fake.registerModelGraph("MAIN_MODEL_GRAPH");
        expect(() => fake.registerModelGraph("MAIN_MODEL_GRAPH")).toThrow(/already registered/);
    });
});

describe("ASceneController.addModelViewSpec", () => {
    /** A fake controller with two recording scene views and a group view class. */
    function fakeController() {
        const record = (name: string, log: any[]) => ({
            addModelViewSpec: (m: any, v: any) => log.push([name, m, v]),
        });
        const log: any[] = [];
        const views: {[name: string]: any} = {MAIN: record("MAIN", log), OVERLAY: record("OVERLAY", log)};
        const fake: any = Object.create(ASceneController.prototype);
        fake.mapOverSceneViews = (f: any) => Object.values(views).forEach(f);
        fake.getSceneView = (name: string) => views[name];
        fake.getGroupViewClass = () => "GroupView";
        return {fake, log};
    }

    test("forwards to every scene view", () => {
        const {fake, log} = fakeController();
        fake.addModelViewSpec("Model", "View");
        expect(log).toEqual([["MAIN", "Model", "View"], ["OVERLAY", "Model", "View"]]);
    });

    test("with sceneViewName, goes to that scene view only", () => {
        const {fake, log} = fakeController();
        fake.addModelViewSpec("Model", "View", undefined, "OVERLAY");
        expect(log).toEqual([["OVERLAY", "Model", "View"]]);
    });

    test("with no view class, maps the model class to the controller's group view", () => {
        const {fake, log} = fakeController();
        fake.addModelViewSpec("Model");
        expect(log).toEqual([["MAIN", "Model", "GroupView"], ["OVERLAY", "Model", "GroupView"]]);
    });
});
