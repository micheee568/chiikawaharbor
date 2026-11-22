/**
 * Tests for the camera-defined Two.js coordinate conventions:
 * - world -> pixel -> world round trips for every convention, at several zoom and pan values;
 * - `PIXELS` gives exactly the root transform Two.js scenes always had (`translation = -position * zoom`,
 *   `scale = zoom`);
 * - the world conventions put the camera position at the canvas center, scale by the orthographic extent, and flip y
 *   only for `WORLD_Y_UP`;
 * - an `ATwoJSSceneView` applies the mapping to its root group, re-syncs when the canvas is resized or the convention
 *   changes, and counter-flips text under `WORLD_Y_UP`.
 */
// Import order matters: see the note in RenderMatrix.test.ts (in scene/__tests__).
import {AMeshModel2D} from "../../nodes/2d/mesh2d/AMeshModel2D";
import {ACameraModel2D} from "../ACameraModel2D";
import {TwoJSConvention, TwoJSRootTransformFor} from "../TwoJSConvention";
import {ACamera} from "../../../math/camera/ACamera";
import {V2, Vec2} from "../../../math";
import {ATwoJSSceneView} from "../../../rendering/twojs/ATwoJSSceneView";
import {ATwoJSNodeView} from "../../../rendering/twojs/ATwoJSNodeView";
import {ATwoJSTextGraphic} from "../../../rendering/twojs/graphicelements";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

/** An orthographic 2D camera with half-height `h` (explicit near/far, so no app state is needed). */
function camera2D(h: number = 1): ACameraModel2D {
    return new ACameraModel2D(ACamera.CreateOrthographic(-h, h, -h, h, 0.1, 10));
}

const ALL_CONVENTIONS = [TwoJSConvention.PIXELS, TwoJSConvention.WORLD_Y_UP, TwoJSConvention.WORLD_Y_DOWN];

describe("TwoJSConvention mappings", () => {
    test("world -> pixel -> world round trips for every convention, zoom and pan", () => {
        const points = [V2(0, 0), V2(1.5, -2), V2(-30, 12.25)];
        for (const convention of ALL_CONVENTIONS) {
            for (const zoom of [0.5, 1, 3]) {
                for (const pan of [V2(0, 0), V2(4, -7)]) {
                    const cam = camera2D(6);
                    cam.twoJSConvention = convention;
                    cam.camera.zoom = zoom;
                    cam.prsa.position = pan;
                    for (const p of points) {
                        const px = cam.worldToPixel(p, 640, 480);
                        const back = cam.pixelToWorld(px, 640, 480);
                        expect(back.x).toBeCloseTo(p.x, 9);
                        expect(back.y).toBeCloseTo(p.y, 9);
                    }
                }
            }
        }
    });

    test("PIXELS is today's mapping: translation = -position * zoom, scale = zoom, independent of canvas size", () => {
        const cam = camera2D();
        expect(cam.twoJSConvention).toBe(TwoJSConvention.PIXELS); // the default
        cam.prsa.position = V2(10, 20);
        cam.camera.zoom = 2;
        for (const [w, h] of [[800, 600], [300, 900]]) {
            const t = cam.getTwoJSRootTransform(w, h);
            expect([t.translation.x, t.translation.y]).toEqual([-20, -40]);
            expect([t.scale.x, t.scale.y]).toEqual([2, 2]);
        }
    });

    test("WORLD_Y_DOWN: the camera position is drawn at the canvas center, +y points down, s = zoom * H / (2h)", () => {
        const cam = camera2D(6);
        cam.twoJSConvention = TwoJSConvention.WORLD_Y_DOWN;
        cam.prsa.position = V2(1, 2);
        const center = cam.worldToPixel(V2(1, 2), 600, 300);
        expect([center.x, center.y]).toEqual([300, 150]);
        const s = 300 / 12; // zoom 1, H = 300, 2h = 12
        const below = cam.worldToPixel(V2(1, 3), 600, 300);
        expect(below.y).toBeCloseTo(150 + s, 10);
        const right = cam.worldToPixel(V2(2, 2), 600, 300);
        expect(right.x).toBeCloseTo(300 + s, 10);
    });

    test("WORLD_Y_UP: +y points up the screen (negative y scale)", () => {
        const t = TwoJSRootTransformFor(TwoJSConvention.WORLD_Y_UP, {position: V2(0, 0), zoom: 1, halfHeight: 1}, 200, 100);
        expect(t.scale.x).toBeCloseTo(50, 10);
        expect(t.scale.y).toBeCloseTo(-50, 10);
        const cam = camera2D(1);
        cam.twoJSConvention = TwoJSConvention.WORLD_Y_UP;
        expect(cam.worldToPixel(V2(0, 1), 200, 100).y).toBeCloseTo(0, 10); // top edge
    });

    test("zoom in a world convention pivots on the camera position at the canvas center", () => {
        const cam = camera2D(6);
        cam.twoJSConvention = TwoJSConvention.WORLD_Y_DOWN;
        cam.prsa.position = V2(3, -1);
        const before = cam.worldToPixel(V2(3, -1), 500, 500);
        cam.camera.zoom = 4;
        const after = cam.worldToPixel(V2(3, -1), 500, 500);
        expect(after.x).toBeCloseTo(before.x, 9);
        expect(after.y).toBeCloseTo(before.y, 9);
        expect(after.x).toBeCloseTo(250, 9);
    });
});

describe("ATwoJSSceneView applies the camera's convention", () => {
    /** A fake controller whose context reports `size`, with the methods Two.js node views call. */
    function fakeController(camera: ACameraModel2D, size: {w: number, h: number}): any {
        return {
            model: {cameraModel: camera},
            cameraModel: camera,
            windowName: "testWindow",
            context: {getShape: () => V2(size.w, size.h)},
            registerViewForHitTesting() {},
            unregisterViewForHitTesting() {},
        };
    }

    function groupScale(view: ATwoJSSceneView): Vec2 {
        const s: any = view.twoGroup.scale;
        return typeof s === "number" ? V2(s, s) : V2(s.x, s.y);
    }

    test("WORLD_Y_DOWN: the root group gets the centered mapping, and re-syncs when the canvas is resized", () => {
        const cam = camera2D(6);
        cam.twoJSConvention = TwoJSConvention.WORLD_Y_DOWN;
        const size = {w: 600, h: 600};
        const view = new ATwoJSSceneView(fakeController(cam, size));
        expect(view.twoGroup.translation.x).toBeCloseTo(300, 10);
        expect(view.twoGroup.translation.y).toBeCloseTo(300, 10);
        expect(groupScale(view).x).toBeCloseTo(50, 10);
        expect(view.yFlipped).toBe(false);

        // A resize changes the context size, then resizes the camera, which fires the camera-change listener.
        size.w = 900;
        size.h = 300;
        cam.onCanvasResize(900, 300);
        expect(view.twoGroup.translation.x).toBeCloseTo(450, 10);
        expect(view.twoGroup.translation.y).toBeCloseTo(150, 10);
        expect(groupScale(view).x).toBeCloseTo(25, 10);
    });

    test("PIXELS keeps a plain-number scale, as before conventions existed", () => {
        const cam = camera2D();
        cam.camera.zoom = 2;
        const view = new ATwoJSSceneView(fakeController(cam, {w: 600, h: 600}));
        expect(view.twoGroup.scale).toBe(2);
    });

    test("WORLD_Y_UP flips the root group and counter-flips text, including after a convention change", () => {
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {}); // the test model has no parent
        try {
            class TextView extends ATwoJSNodeView {
                text!: ATwoJSTextGraphic;
                init(): void {
                    this.text = new ATwoJSTextGraphic("label", 12);
                    this.registerAndAddGraphic(this.text);
                }
                update(): void {}
            }
            const cam = camera2D(1);
            const view = new ATwoJSSceneView(fakeController(cam, {w: 400, h: 400}));
            view.setDefaultViewClass(TextView);
            const model = new AMeshModel2D();
            view.onModelNodeAdded(model);
            const nodeView = view.getViewListForModel(model)[0] as TextView;
            expect(nodeView.text.yFlipped).toBe(false);

            // Switching the camera to WORLD_Y_UP re-syncs (it is reactive state) and counter-flips existing text.
            cam.twoJSConvention = TwoJSConvention.WORLD_Y_UP;
            expect(view.yFlipped).toBe(true);
            expect(groupScale(view).y).toBeLessThan(0);
            expect(nodeView.text.yFlipped).toBe(true);

            // Text added while flipped is counter-flipped when it is attached.
            const model2 = new AMeshModel2D();
            view.onModelNodeAdded(model2);
            expect((view.getViewListForModel(model2)[0] as TextView).text.yFlipped).toBe(true);

            // And back.
            cam.twoJSConvention = TwoJSConvention.PIXELS;
            expect(view.yFlipped).toBe(false);
            expect(nodeView.text.yFlipped).toBe(false);
        } finally {
            warnSpy.mockRestore();
        }
    });

    test("cursorToWorld maps the cursor through the convention", () => {
        const cam = camera2D(6);
        cam.twoJSConvention = TwoJSConvention.WORLD_Y_DOWN;
        cam.prsa.position = V2(1, 1);
        const view = new ATwoJSSceneView(fakeController(cam, {w: 600, h: 600}));
        const world = view.cursorToWorld({cursorPosition: V2(300, 350)} as any)!;
        expect(world.x).toBeCloseTo(1, 10);
        expect(world.y).toBeCloseTo(2, 10); // 50 px down at 50 px per unit
    });
});
