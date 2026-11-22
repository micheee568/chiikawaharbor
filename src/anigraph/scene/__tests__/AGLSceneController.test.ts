/**
 * Tests for `AGLSceneController.setCurrentRenderTarget`. Switching back to the canvas
 * (`null` or no argument) used to leave `currentRenderTarget` pointing at the old render target.
 *
 * `AGLSceneController` needs a real WebGL renderer to construct, so, like `ASceneController.test.ts`, this calls the
 * real prototype method against a small fake `this` with only what the method reads (`context.setRenderTarget`).
 */
// Import order matters: see the note in RenderMatrix.test.ts.
import {AMeshModel2D} from "../nodes/2d/mesh2d/AMeshModel2D";
import {AGLSceneController} from "../AGLSceneController";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

function makeFakeController() {
    const setRenderTarget = jest.fn();
    const fake: any = {context: {setRenderTarget}, _currentRenderTarget: null};
    Object.defineProperty(fake, "currentRenderTarget", {
        get: () => fake._currentRenderTarget,
    });
    return {fake, setRenderTarget};
}

describe("AGLSceneController.setCurrentRenderTarget", () => {
    test("setting a target records it and hands its three.js target to the renderer", () => {
        const {fake, setRenderTarget} = makeFakeController();
        const target: any = {target: "THREE_TARGET"};
        AGLSceneController.prototype.setCurrentRenderTarget.call(fake, target);
        expect(fake.currentRenderTarget).toBe(target);
        expect(setRenderTarget).toHaveBeenLastCalledWith("THREE_TARGET");
    });

    test.each([null, undefined])("switching back to the canvas with %p resets currentRenderTarget to null", (arg) => {
        const {fake, setRenderTarget} = makeFakeController();
        AGLSceneController.prototype.setCurrentRenderTarget.call(fake, {target: "THREE_TARGET"} as any);
        AGLSceneController.prototype.setCurrentRenderTarget.call(fake, arg);
        expect(fake.currentRenderTarget).toBeNull();
        expect(setRenderTarget).toHaveBeenLastCalledWith(null);
    });
});

// ── Multi-pass rendering (Nov 2026 update) ──────────────────────────────────────────────────────────────────────────
// These build a controller object from AGLSceneController.prototype without running its constructor (which needs a
// real WebGL renderer), and give it the fields the methods under test read.
import {ARenderPass} from "../ARenderPass";
import {ASceneViewsAndTargets} from "../ASceneViewsAndTargets";
import {ARenderTarget} from "../../rendering/target/ARenderTarget";
import {ACameraView} from "../camera";

function makeController(drawingBuffer: [number, number] = [800, 600]) {
    const calls: string[] = [];
    const renderer = {
        getDrawingBufferSize: (v: any) => { v.x = drawingBuffer[0]; v.y = drawingBuffer[1]; return v; },
    };
    const context: any = {
        renderer,
        calls,
        setRenderTarget: (t: any) => calls.push(`setRenderTarget(${t ? "target" : null})`),
        setScissorTest: (v: boolean) => calls.push(`setScissorTest(${v})`),
        setViewport: (...a: any[]) => calls.push(`setViewport(${a.join(",")})`),
        getShape: () => ({x: 400, y: 300}),
    };
    const c: any = Object.create(AGLSceneController.prototype);
    c._renderPasses = [];
    c._mainRenderPass = undefined;
    c._currentRenderTarget = null;
    c._sceneViewsAndTargets = new ASceneViewsAndTargets();
    c._debugTargetPass = undefined;
    c._debugViewControlName = undefined;
    Object.defineProperty(c, "context", {get: () => context});
    return {c, context, drawingBuffer};
}

function scenePass(name: string, extra: any = {}) {
    return new ARenderPass({name, sceneView: {threeJSScene: name} as any, cameraModel: {} as any, ...extra});
}

function rawPass(name: string, extra: any = {}) {
    return new ARenderPass({name, scene: {} as any, camera: {} as any, ...extra});
}

describe("AGLSceneController render-pass list", () => {
    test("addRenderPass returns the pass and getRenderPass finds it by name", () => {
        const {c} = makeController();
        const p = c.addRenderPass(scenePass("a"));
        expect(c.getRenderPass("a")).toBe(p);
        expect(c.getRenderPass("nope")).toBeUndefined();
    });

    test("duplicate pass names throw", () => {
        const {c} = makeController();
        c.addRenderPass(scenePass("a"));
        expect(() => c.addRenderPass(scenePass("a"))).toThrow(/already exists/);
    });

    test("M12: inserting a pass at position 0 changes draw order but not the main pass", () => {
        const {c} = makeController();
        const main = c.addRenderPass(scenePass("main"));
        c._mainRenderPass = main; // what _initDefaultRenderPassIfNone does for the automatic pass
        const mirror = c.addRenderPass(scenePass("mirror"), 0);
        expect(c.renderPassList[0]).toBe(mirror);
        expect(c.mainRenderPass).toBe(main);
    });

    test("with no default pass, mainRenderPass falls back to the first pass that draws a scene view (skipping raw-scene passes)", () => {
        const {c} = makeController();
        c.addRenderPass(rawPass("post"));
        const camA = c.addRenderPass(scenePass("cameraA"));
        c.addRenderPass(scenePass("overlay"));
        expect(c.mainRenderPass).toBe(camA);
    });

    test("setMainRenderPass picks the main pass (by object or name), and rejects passes not in the list or without a scene view", () => {
        const {c} = makeController();
        c.addRenderPass(scenePass("a"));
        const b = c.addRenderPass(scenePass("b"));
        c.addRenderPass(rawPass("post"));
        c.setMainRenderPass("b");
        expect(c.mainRenderPass).toBe(b);
        expect(() => c.setMainRenderPass(scenePass("stranger"))).toThrow(/not in the render-pass list/);
        expect(() => c.setMainRenderPass("post")).toThrow(/doesn't draw a scene view/);
    });

    test("removeRenderPass removes a pass, and the main pass falls back if it was removed", () => {
        const {c} = makeController();
        const a = c.addRenderPass(scenePass("a"));
        const b = c.addRenderPass(scenePass("b"));
        c.setMainRenderPass(b);
        expect(c.removeRenderPass("b")).toBe(true);
        expect(c.mainRenderPass).toBe(a);
        expect(c.removeRenderPass("b")).toBe(false);
    });

    test("M2: renderPasses() ends on the canvas, so currentRenderTarget is null and later drawing goes to the screen", () => {
        const {c, context} = makeController();
        const target = c.addRenderTarget("rt", {width: 4, height: 4});
        const offscreen = c.addRenderPass(rawPass("offscreen", {renderTarget: target}));
        offscreen.render = (_ctx: any, ctl: any) => ctl.setCurrentRenderTarget(offscreen.renderTarget);
        c.renderPasses(context);
        expect(c.currentRenderTarget).toBeNull();
        expect(context.calls.slice(-4)).toEqual([
            "setRenderTarget(target)", "setRenderTarget(null)", "setScissorTest(false)", "setViewport(0,0,400,300)",
        ]);
    });
});

describe("AGLSceneController render targets", () => {
    test("addRenderTarget(width, height) still works, returns the target, and gives it an automatic name", () => {
        const {c} = makeController();
        const t0 = c.addRenderTarget(16, 8);
        const t1 = c.addRenderTarget(16, 8);
        expect(t0).toBeInstanceOf(ARenderTarget);
        expect([t0.name, t1.name]).toEqual(["target0", "target1"]);
        expect([t0.width, t0.height]).toEqual([16, 8]);
        expect(c.renderTargets).toEqual([t0, t1]);
        expect(t0.isManaged).toBe(false);
    });

    test("a named target with no size is managed at the drawing-buffer size; scale and depth options apply", () => {
        const {c} = makeController([800, 600]);
        const full = c.addRenderTarget("scene", {depth: true});
        const half = c.addRenderTarget("blur", {scale: 0.5, format: "rgba8"});
        expect([full.width, full.height, full.isManaged, full.hasDepth]).toEqual([800, 600, true, true]);
        expect([half.width, half.height]).toEqual([400, 300]);
        expect(c.getRenderTarget("blur")).toBe(half);
    });

    test("managed targets follow the drawing buffer when synced; fixed targets don't", () => {
        const {c, drawingBuffer} = makeController([800, 600]);
        const managed = c.addRenderTarget("scene");
        const fixed = c.addRenderTarget("mirror", {width: 256, height: 256});
        drawingBuffer[0] = 1000; drawingBuffer[1] = 500;
        c.syncManagedRenderTargets();
        expect([managed.width, managed.height]).toEqual([1000, 500]);
        expect([fixed.width, fixed.height]).toEqual([256, 256]);
    });

    test("duplicate target names throw; an existing ARenderTarget can be registered under a name", () => {
        const {c} = makeController();
        c.addRenderTarget("a", {width: 2, height: 2});
        expect(() => c.addRenderTarget("a", {width: 2, height: 2})).toThrow(/already exists/);
        const mine = ARenderTarget.CreateRGBA8(4, 4);
        expect(c.addRenderTarget("mine", mine)).toBe(mine);
        expect(mine.name).toBe("mine");
    });

    test("addPingPongTarget registers two targets and returns a pair over them", () => {
        const {c} = makeController();
        const pair = c.addPingPongTarget("trail", {width: 4, height: 4});
        expect(c.renderTargets.map((t: any) => t.name)).toEqual(["trail.a", "trail.b"]);
        expect(pair.read).toBe(c.getRenderTarget("trail.a"));
        pair.swap();
        expect(pair.read).toBe(c.getRenderTarget("trail.b"));
    });

    test("M4: _unSetModel frees every registered target, empties the target and pass lists, and resets the main pass", () => {
        const {c} = makeController();
        const t = c.addRenderTarget("scene", {width: 4, height: 4});
        const dispose = jest.spyOn(t.target as any, "dispose");
        c.addRenderPass(scenePass("main"));
        c.clearSubscriptions = jest.fn();
        Object.defineProperty(c, "view", {get: () => ({release: jest.fn()})});
        c._releaseSceneViews = jest.fn();
        c._unSetModel();
        expect(dispose).toHaveBeenCalled();
        expect(t.isDisposed).toBe(true);
        expect(c.renderTargets).toEqual([]);
        expect(c.renderPassList).toEqual([]);
        expect(c._mainRenderPass).toBeUndefined();
    });
});

describe("AGLSceneController.cameraViewForPass", () => {
    function cameraView(name: string) {
        const v = Object.create(ACameraView.prototype);
        Object.defineProperty(v, "threeJSCamera", {value: name});
        return v;
    }

    test("uses the camera view in the pass's own scene view when there is one (e.g. an overlay graph's camera)", () => {
        const {c} = makeController();
        const own = cameraView("ownCam");
        const pass = new ARenderPass({name: "overlay", sceneView: {getViewListForModel: () => [own]} as any, cameraModel: {} as any});
        c.addRenderPass(pass);
        Object.defineProperty(c, "mainSceneView", {get: () => ({getViewListForModel: () => []})});
        expect(c.cameraViewForPass(pass)).toBe(own);
    });

    test("falls back to the main scene view when the pass's scene view has no camera view (e.g. an ink pass whose default view class is a plain group)", () => {
        const {c} = makeController();
        const main = cameraView("mainCam");
        const pass = new ARenderPass({name: "ink", sceneView: {getViewListForModel: () => [{notACamera: true}]} as any, cameraModel: {} as any});
        c.addRenderPass(pass);
        Object.defineProperty(c, "mainSceneView", {get: () => ({getViewListForModel: () => [main]})});
        expect(c.cameraViewForPass(pass)).toBe(main);
    });
});

describe("AGLSceneController render-target debug view", () => {
    test("the dropdown options list Off, then every target, with a depth entry for targets that have depth", () => {
        const {c} = makeController();
        c.addRenderTarget("scene", {width: 4, height: 4, depth: true});
        c.addRenderTarget("mirror", {width: 4, height: 4});
        expect(c.renderTargetDebugOptions()).toEqual(["Off", "scene", "scene (depth)", "mirror"]);
    });

    test("showInRenderTargetDebugView selects a target's color or depth, and Off/unknown hides the pass", () => {
        const {c} = makeController();
        const scene = c.addRenderTarget("scene", {width: 4, height: 4, depth: true});
        const pass = c.enableRenderTargetDebugView(); // no app state in tests, so no controls are added
        expect(c.enableRenderTargetDebugView()).toBe(pass);
        expect(pass.visible).toBe(false);
        expect(pass.interactive).toBe(false);
        c.showInRenderTargetDebugView("scene (depth)");
        expect(pass.source).toEqual({target: scene, kind: "depth"});
        expect(pass.visible).toBe(true);
        c.showInRenderTargetDebugView("scene");
        expect(pass.source).toEqual({target: scene, kind: "color"});
        c.showInRenderTargetDebugView("nonexistent");
        expect(pass.visible).toBe(false);
        c.showInRenderTargetDebugView("scene");
        c.showInRenderTargetDebugView("Off");
        expect(pass.source).toBeUndefined();
        expect(pass.visible).toBe(false);
    });

    test("the debug pass is not in renderPassList, and renderPasses draws it after every listed pass, only while it has a source", () => {
        const {c, context} = makeController();
        c.addRenderTarget("scene", {width: 4, height: 4});
        const order: string[] = [];
        const main = c.addRenderPass(scenePass("main"));
        main.render = () => order.push("main");
        const pass = c.enableRenderTargetDebugView();
        pass.render = () => order.push("debug");
        expect(c.renderPassList).not.toContain(pass);
        c.renderPasses(context);
        expect(order).toEqual(["main"]);
        c.showInRenderTargetDebugView("scene");
        c.renderPasses(context);
        expect(order).toEqual(["main", "main", "debug"]);
    });
});
