/**
 * Tests for `ARenderPass`: the pass's viewport math against a hand-written split-screen equivalent, and
 * `render()`'s call sequence against a minimal mock of `AGLContext`/`AGLSceneController`: a pass makes the same
 * renderer calls (viewport, clear, `render(scene, camera)`) as a hand-written main loop would.
 *
 * Also tests `findPassAtCursor`'s front-to-back hit-testing (which pass receives a cursor event), against fake passes.
 */
// Import order matters once real node-model/interaction classes are constructed below (the viewport tests only
// use `{} as any` stand-ins) -- see `RenderMatrix.test.ts`'s note. The priming import must also be referenced as a
// value: `@babel/preset-typescript` elides an import that never is.
import {AMeshModel2D} from "../nodes/2d/mesh2d/AMeshModel2D";
import {ARenderPass, findPassAtCursor} from "../ARenderPass";
import {AInteraction, AMockInteractionEvent} from "../../interaction";
import {V2} from "../../math";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

function mockEventAt(x: number, y: number) {
    const interaction = new AInteraction(AMockInteractionEvent.GetMockElement());
    return new AMockInteractionEvent(interaction, V2(x, y), false, false, false, {} as any);
}

function fakePass(name: string, viewport: [number, number, number, number], opts: {interactive?: boolean, visible?: boolean} = {}) {
    return new ARenderPass({
        name, sceneView: {} as any, cameraModel: {} as any, viewport,
        interactive: opts.interactive, visible: opts.visible,
    });
}

describe("findPassAtCursor", () => {
    test("a cursor over a single pass's viewport returns that pass", () => {
        const main = fakePass("main", [0, 0, 1, 1]);
        expect(findPassAtCursor([main], mockEventAt(0, 0))).toBe(main);
    });

    test("a cursor outside every pass's viewport returns undefined", () => {
        const left = fakePass("left", [0, 0, 0.5, 1]);
        expect(findPassAtCursor([left], mockEventAt(0.9, 0))).toBeUndefined();
    });

    test("checks front-to-back (reverse list order): a HUD pass added after the world pass it overlaps wins", () => {
        const world = fakePass("world", [0, 0, 1, 1]);
        const hud = fakePass("hud", [0, 0, 0.5, 0.5]); // bottom-left corner, overlapping `world`
        // cursor over the overlap region: canvas-global ndc (-0.5, -0.5) -> viewport-fraction (0.25, 0.25),
        // inside both [0,0,1,1] and [0,0,0.5,0.5].
        const event = mockEventAt(-0.5, -0.5);
        expect(findPassAtCursor([world, hud], event)).toBe(hud);
        // Outside the HUD's corner but still over the world pass: only `world` qualifies.
        expect(findPassAtCursor([world, hud], mockEventAt(0.9, 0.9))).toBe(world);
    });

    test("a display-only pass (interactive: false) is skipped, letting the pass underneath receive the event", () => {
        const world = fakePass("world", [0, 0, 1, 1]);
        const overlay = fakePass("overlay", [0, 0, 1, 1], {interactive: false});
        expect(findPassAtCursor([world, overlay], mockEventAt(0, 0))).toBe(world);
    });

    test("an invisible pass is skipped even if interactive", () => {
        const world = fakePass("world", [0, 0, 1, 1]);
        const hiddenHud = fakePass("hiddenHud", [0, 0, 1, 1], {visible: false});
        expect(findPassAtCursor([world, hiddenHud], mockEventAt(0, 0))).toBe(world);
    });

    test("an empty pass list returns undefined", () => {
        expect(findPassAtCursor([], mockEventAt(0, 0))).toBeUndefined();
    });
});

describe("ARenderPass.worldPointAtCursor", () => {
    function fakeCamera(worldPoint: any) {
        const calls: any[] = [];
        return {calls, ndcToWorld: (ndc: any) => { calls.push(ndc); return worldPoint; }};
    }

    test("passes this pass's own local NDC (not the canvas-global one) to this pass's own camera's ndcToWorld", () => {
        const camera = fakeCamera(V2(42, 7));
        const pass = new ARenderPass({name: "right", sceneView: {} as any, cameraModel: camera as any, viewport: [0.5, 0, 0.5, 1]});
        // canvas-global (0.5, 0) -> local (0, 0) in the right-half viewport (see AInteraction.test.ts's identical case).
        const result = pass.worldPointAtCursor(mockEventAt(0.5, 0));

        expect(result).toEqual(V2(42, 7));
        expect(camera.calls).toHaveLength(1);
        expect(camera.calls[0].x).toBeCloseTo(0);
        expect(camera.calls[0].y).toBeCloseTo(0);
    });

    test("returns undefined, and never calls ndcToWorld, when the cursor is outside this pass's viewport", () => {
        const camera = fakeCamera(V2(1, 1));
        const pass = new ARenderPass({name: "right", sceneView: {} as any, cameraModel: camera as any, viewport: [0.5, 0, 0.5, 1]});
        const result = pass.worldPointAtCursor(mockEventAt(-0.5, 0)); // in the left half

        expect(result).toBeUndefined();
        expect(camera.calls).toHaveLength(0);
    });
});

describe("ARenderPass.pixelViewport", () => {
    test("full-canvas default matches [0, 0, w, h]", () => {
        const pass = new ARenderPass({name: "main", sceneView: {} as any, cameraModel: {} as any});
        expect(pass.pixelViewport([800, 600])).toEqual([0, 0, 800, 600]);
    });

    /** A hand-written left/right split-screen, as a multi-pass scene's onAnimationFrameCallback might compute it:
     *  let vsize = 0.5;
     *  let leftViewport = [0, h*vsize*0.5, w*vsize, h*vsize];
     *  let rightViewport = [w-w*vsize, h*vsize*0.5, w*vsize, h*vsize];
     * Two ARenderPasses with the equivalent fractional viewports must reproduce it exactly. */
    test("matches hand-written left/right split-screen viewports", () => {
        const w = 1000, h = 400, vsize = 0.5;
        const leftViewport = [0, h * vsize * 0.5, w * vsize, h * vsize];
        const rightViewport = [w - w * vsize, h * vsize * 0.5, w * vsize, h * vsize];

        const leftPass = new ARenderPass({
            name: "left", sceneView: {} as any, cameraModel: {} as any,
            viewport: [0, vsize * 0.5, vsize, vsize],
        });
        const rightPass = new ARenderPass({
            name: "right", sceneView: {} as any, cameraModel: {} as any,
            viewport: [1 - vsize, vsize * 0.5, vsize, vsize],
        });

        expect(leftPass.pixelViewport([w, h])).toEqual(leftViewport);
        expect(rightPass.pixelViewport([w, h])).toEqual(rightViewport);
    });

    test("scales with canvas size (normalized, not baked to one resolution)", () => {
        const pass = new ARenderPass({name: "p", sceneView: {} as any, cameraModel: {} as any, viewport: [0.25, 0.25, 0.5, 0.5]});
        expect(pass.pixelViewport([200, 100])).toEqual([50, 25, 100, 50]);
        expect(pass.pixelViewport([400, 200])).toEqual([100, 50, 200, 100]);
    });
});

describe("ARenderPass.render", () => {
    function mockContext(shape: [number, number]) {
        const calls: string[] = [];
        return {
            calls,
            getShape: () => ({x: shape[0], y: shape[1]}),
            setViewport: (...args: any[]) => calls.push(`setViewport(${args.join(",")})`),
            setScissor: (...args: any[]) => calls.push(`setScissor(${args.join(",")})`),
            setScissorTest: (v: boolean) => calls.push(`setScissorTest(${v})`),
            setRenderTarget: (t: any) => calls.push(`setRenderTarget(${t})`),
            clearBuffers: (color: boolean, depth: boolean) => calls.push(`clearBuffers(${color},${depth})`),
            renderer: {render: (scene: any, camera: any) => calls.push(`render(${scene},${camera})`)},
        };
    }

    /** A controller stand-in: `setCurrentRenderTarget` is recorded in the context's call list (the real one calls
     * `context.setRenderTarget`), and `cameraViewForPass` returns a fixed camera. */
    function mockController(context: {calls: string[]}, cameraThreeJS: string) {
        const controller: any = {
            currentRenderTarget: null,
            setCurrentRenderTarget: (t: any) => {
                controller.currentRenderTarget = t ?? null;
                context.calls.push(`setCurrentRenderTarget(${t ? t.name : null})`);
            },
            cameraViewForPass: (_pass: any) => ({threeJSCamera: cameraThreeJS}),
        };
        return controller;
    }

    /** A stand-in ARenderTarget with a three.js-like `target` whose viewport/scissor are recorded. */
    function fakeTarget(name: string, width: number, height: number) {
        const rec: any = {};
        const vec = (key: string) => ({set: (...a: number[]) => { rec[key] = a; }});
        return {
            name, rec,
            targetTexture: {threejs: `${name}Tex`, name: `${name}Tex`},
            target: {width, height, viewport: vec("viewport"), scissor: vec("scissor"), scissorTest: false},
        };
    }

    test("an on-canvas pass binds the canvas through the controller first, then sets the viewport and a matching scissor rect, clears, and draws", () => {
        const context = mockContext([800, 600]);
        const controller = mockController(context, "mainCamera");
        const pass = new ARenderPass({name: "main", sceneView: {threeJSScene: "mainScene"} as any, cameraModel: {} as any});

        pass.render(context as any, controller as any);

        expect(context.calls).toEqual([
            "setCurrentRenderTarget(null)",
            "setViewport(0,0,800,600)",
            "setScissor(0,0,800,600)",
            "setScissorTest(true)",
            "clearBuffers(true,true)",
            "render(mainScene,mainCamera)",
        ]);
    });

    test("an invisible pass makes no calls at all (and runs no hooks)", () => {
        const context = mockContext([800, 600]);
        const controller = mockController(context, "cam");
        const before = jest.fn();
        const pass = new ARenderPass({name: "hidden", sceneView: {threeJSScene: "s"} as any, cameraModel: {} as any, visible: false, beforeRender: before});

        pass.render(context as any, controller as any);

        expect(context.calls).toEqual([]);
        expect(before).not.toHaveBeenCalled();
    });

    test("clearDepth-only (a HUD-style pass) does not clear color", () => {
        const context = mockContext([800, 600]);
        const controller = mockController(context, "hudCam");
        const pass = new ARenderPass({
            name: "hud", sceneView: {threeJSScene: "hudScene"} as any, cameraModel: {} as any,
            clearColor: false, clearDepth: true,
        });

        pass.render(context as any, controller as any);

        expect(context.calls).toContain("clearBuffers(false,true)");
    });

    test("a second pass's scissor rect matches its own viewport, not the first pass's (WebGLRenderer.clear() clears the whole framebuffer unless scissor-scoped)", () => {
        const context = mockContext([1000, 400]);
        const controller = mockController(context, "cam");
        const leftPass = new ARenderPass({name: "left", sceneView: {threeJSScene: "leftScene"} as any, cameraModel: {} as any, viewport: [0, 0.25, 0.5, 0.5]});
        const rightPass = new ARenderPass({name: "right", sceneView: {threeJSScene: "rightScene"} as any, cameraModel: {} as any, viewport: [0.5, 0.25, 0.5, 0.5]});

        leftPass.render(context as any, controller as any);
        rightPass.render(context as any, controller as any);

        expect(context.calls).toEqual([
            "setCurrentRenderTarget(null)", "setViewport(0,100,500,200)", "setScissor(0,100,500,200)", "setScissorTest(true)",
            "clearBuffers(true,true)", "render(leftScene,cam)",
            "setCurrentRenderTarget(null)", "setViewport(500,100,500,200)", "setScissor(500,100,500,200)", "setScissorTest(true)",
            "clearBuffers(true,true)", "render(rightScene,cam)",
        ]);
    });

    test("M1: an offscreen pass sets its viewport and scissor on the target, in the target's pixels (not the canvas's), and never calls the canvas setViewport", () => {
        const context = mockContext([800, 600]);
        const controller = mockController(context, "cam");
        const target = fakeTarget("rt", 256, 128);
        const pass = new ARenderPass({
            name: "offscreen", sceneView: {threeJSScene: "s"} as any, cameraModel: {} as any,
            renderTarget: target as any, viewport: [0.5, 0, 0.5, 1],
        });

        pass.render(context as any, controller as any);

        expect(target.rec.viewport).toEqual([128, 0, 128, 128]);
        expect(target.rec.scissor).toEqual([128, 0, 128, 128]);
        expect(target.target.scissorTest).toBe(true);
        expect(context.calls).toEqual(["setCurrentRenderTarget(rt)", "clearBuffers(true,true)", "render(s,cam)"]);
    });

    test("M2: switching targets goes through controller.setCurrentRenderTarget, so currentRenderTarget stays accurate", () => {
        const context = mockContext([800, 600]);
        const controller = mockController(context, "cam");
        const target = fakeTarget("rt", 64, 64);
        new ARenderPass({name: "a", sceneView: {threeJSScene: "s"} as any, cameraModel: {} as any, renderTarget: target as any})
            .render(context as any, controller as any);
        expect(controller.currentRenderTarget).toBe(target);
        new ARenderPass({name: "b", sceneView: {threeJSScene: "s"} as any, cameraModel: {} as any})
            .render(context as any, controller as any);
        expect(controller.currentRenderTarget).toBeNull();
    });

    test("hooks: beforeRender runs before the target is bound and afterRender after the draw, each with (pass, controller)", () => {
        const context = mockContext([10, 10]);
        const controller = mockController(context, "cam");
        const pass = new ARenderPass({
            name: "hooked", sceneView: {threeJSScene: "s"} as any, cameraModel: {} as any,
            beforeRender: (p, c) => { context.calls.push(`before(${p.name},${c === controller})`); },
            afterRender: (p, c) => { context.calls.push(`after(${p.name},${c === controller})`); },
        });
        pass.render(context as any, controller as any);
        expect(context.calls[0]).toBe("before(hooked,true)");
        expect(context.calls[context.calls.length - 1]).toBe("after(hooked,true)");
        expect(context.calls[context.calls.length - 2]).toBe("render(s,cam)");
    });

    test("a raw-scene pass draws its own scene and camera (THREE objects or anything with getThreeJSScene/getThreeJSCamera) without asking the controller for a camera", () => {
        const context = mockContext([10, 10]);
        const controller = mockController(context, "shouldNotBeUsed");
        const pass = new ARenderPass({
            name: "raw",
            scene: {getThreeJSScene: () => "rawScene"} as any,
            camera: {getThreeJSCamera: () => "rawCamera"} as any,
        });
        expect(pass.drawsSceneView).toBe(false);
        pass.render(context as any, controller as any);
        expect(context.calls).toContain("render(rawScene,rawCamera)");
    });

    test("inputs are bound on inputMaterial every frame: a target binds its color texture, an ATexture binds itself, a function is evaluated each time", () => {
        const context = mockContext([10, 10]);
        const controller = mockController(context, "cam");
        const bound: [string, any][] = [];
        const material = {setTexture: (name: string, tex: any) => bound.push([name, tex])};
        const target = fakeTarget("scene", 4, 4);
        const depth = {threejs: "depthTex"};
        let frame = 0;
        const pass = new ARenderPass({
            name: "post", scene: {} as any, camera: {} as any, inputMaterial: material as any,
            inputs: {input: target as any, inputDepth: depth as any, dynamic: () => ({threejs: `frame${frame}`}) as any},
        });
        pass.render(context as any, controller as any);
        frame = 1;
        pass.render(context as any, controller as any);
        expect(bound).toEqual([
            ["input", target.targetTexture], ["inputDepth", depth], ["dynamic", {threejs: "frame0"}],
            ["input", target.targetTexture], ["inputDepth", depth], ["dynamic", {threejs: "frame1"}],
        ]);
    });

    test("inputs on a raw THREE.ShaderMaterial-like material set its {name}Map uniform", () => {
        const context = mockContext([10, 10]);
        const controller = mockController(context, "cam");
        const material: any = {uniforms: {}};
        const pass = new ARenderPass({
            name: "post", scene: {} as any, camera: {} as any, inputMaterial: material,
            inputs: {input: {threejs: "T"} as any},
        });
        pass.render(context as any, controller as any);
        expect(material.uniforms.inputMap.value).toBe("T");
    });

    test("a pass with inputs but no inputMaterial throws a clear error", () => {
        const context = mockContext([10, 10]);
        const controller = mockController(context, "cam");
        const pass = new ARenderPass({name: "post", scene: {} as any, camera: {} as any, inputs: {input: {threejs: "T"} as any}});
        expect(() => pass.render(context as any, controller as any)).toThrow(/inputMaterial/);
    });

    describe("hide / viewFilter", () => {
        function obj(name: string, visible = true) { return {name, visible}; }
        function fakeSceneView(viewsByModel: Map<any, any[]>) {
            return {
                threeJSScene: "s",
                getViewListForModel: (m: any) => viewsByModel.get(m) ?? [],
                getNodeViews: () => Array.from(viewsByModel.values()).flat(),
            };
        }

        test("hidden models' views are invisible during the draw only, and restored afterwards", () => {
            const mirror = {}, cat = {};
            const mirrorView = {threejs: obj("mirror")}, catView = {threejs: obj("cat")};
            const sceneView = fakeSceneView(new Map<any, any[]>([[mirror, [mirrorView]], [cat, [catView]]]));
            const context = mockContext([10, 10]);
            let visibleDuringDraw: boolean[] = [];
            (context.renderer as any).render = () => { visibleDuringDraw = [mirrorView.threejs.visible, catView.threejs.visible]; };
            const pass = new ARenderPass({name: "p", sceneView: sceneView as any, cameraModel: {} as any, hide: [mirror as any]});
            pass.render(context as any, mockController(context, "cam") as any);
            expect(visibleDuringDraw).toEqual([false, true]);
            expect(mirrorView.threejs.visible).toBe(true);
        });

        test("viewFilter hides the views it rejects, during the draw only", () => {
            const a = {}, b = {};
            const aView = {threejs: obj("a"), keep: true}, bView = {threejs: obj("b"), keep: false};
            const sceneView = fakeSceneView(new Map<any, any[]>([[a, [aView]], [b, [bView]]]));
            const context = mockContext([10, 10]);
            let during: boolean[] = [];
            (context.renderer as any).render = () => { during = [aView.threejs.visible, bView.threejs.visible]; };
            const pass = new ARenderPass({name: "p", sceneView: sceneView as any, cameraModel: {} as any, viewFilter: (v: any) => v.keep});
            pass.render(context as any, mockController(context, "cam") as any);
            expect(during).toEqual([true, false]);
            expect(bView.threejs.visible).toBe(true);
        });

        test("a view the scene already hid stays hidden after the pass restores (only views the pass changed are restored)", () => {
            const m = {};
            const view = {threejs: obj("m", false)};
            const sceneView = fakeSceneView(new Map<any, any[]>([[m, [view]]]));
            const context = mockContext([10, 10]);
            new ARenderPass({name: "p", sceneView: sceneView as any, cameraModel: {} as any, hide: [m as any]})
                .render(context as any, mockController(context, "cam") as any);
            expect(view.threejs.visible).toBe(false);
        });

        test("views are restored even if the draw throws", () => {
            const m = {};
            const view = {threejs: obj("m")};
            const sceneView = fakeSceneView(new Map<any, any[]>([[m, [view]]]));
            const context = mockContext([10, 10]);
            (context.renderer as any).render = () => { throw new Error("boom"); };
            const pass = new ARenderPass({name: "p", sceneView: sceneView as any, cameraModel: {} as any, hide: [m as any]});
            expect(() => pass.render(context as any, mockController(context, "cam") as any)).toThrow("boom");
            expect(view.threejs.visible).toBe(true);
        });
    });

    test("ping-pong: the pass draws into `write`, an input bound to the pair reads `read`, and autoSwap swaps after the draw", () => {
        const {APingPongTarget} = require("../../rendering/target/APingPongTarget");
        const a = fakeTarget("a", 8, 8), b = fakeTarget("b", 8, 8);
        const pair = new APingPongTarget("trail", a as any, b as any);
        const context = mockContext([10, 10]);
        const controller = mockController(context, "cam");
        const bound: any[] = [];
        const pass = new ARenderPass({
            name: "feedback", scene: {} as any, camera: {} as any, renderTarget: pair, autoSwap: true,
            inputMaterial: {setTexture: (_n: string, t: any) => bound.push(t)} as any, inputs: {prev: pair},
        });
        pass.render(context as any, controller as any);
        expect(context.calls[0]).toBe("setCurrentRenderTarget(b)");
        expect(bound[0]).toBe(a.targetTexture);
        pass.render(context as any, controller as any);
        expect(context.calls).toContain("setCurrentRenderTarget(a)");
        expect(bound[1]).toBe(b.targetTexture);
    });
});

describe("findPassAtCursor and offscreen passes", () => {
    test("an offscreen pass is never hit-tested, even if it is interactive and later in the list", () => {
        const onscreen = new ARenderPass({name: "main", sceneView: {} as any, cameraModel: {} as any});
        const offscreen = new ARenderPass({name: "rt", sceneView: {} as any, cameraModel: {} as any, renderTarget: {target: {}, targetTexture: {}} as any});
        expect(offscreen.interactive).toBe(true);
        expect(findPassAtCursor([onscreen, offscreen], mockEventAt(0, 0))).toBe(onscreen);
        expect(findPassAtCursor([offscreen], mockEventAt(0, 0))).toBeUndefined();
    });
});
