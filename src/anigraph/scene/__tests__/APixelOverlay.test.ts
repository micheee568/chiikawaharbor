/**
 * Tests for {@link APixelOverlay}: the overlay camera maps CSS pixels (origin bottom-left) to NDC, refits on resize,
 * registers itself in a scene model, and gives display-only pass settings by default.
 */
// Import order matters: see the note in RenderMatrix.test.ts.
import {AMeshModel2D} from "../nodes/2d/mesh2d/AMeshModel2D";
import {ASceneModel} from "../ASceneModel";
import {APixelOverlay} from "../APixelOverlay";
import {V3} from "../../math";
import type {AppState} from "../../appstate";
import {ATextTexture} from "../../rendering/text/ATextTexture";

new AMeshModel2D(); // priming reference only -- see the import-order note above.

class TestSceneModel extends ASceneModel {
    protected initScene(...args: any[]): void {}
    initAppState(appState: AppState): void {}
    initCamera(...args: any[]): void {}
    timeUpdate(...args: any[]): void {}
}

/** NDC x, y of world point `(x, y, 0)` through the camera's projection (the camera sits at z = 50 looking down -z). */
function ndc(camera: ReturnType<typeof APixelOverlay.CreateCamera>, x: number, y: number) {
    const viewPoint = V3(x, y, -APixelOverlay.CAMERA_Z);
    const p = camera.camera.projection.appliedToPoint(viewPoint);
    return [p.x, p.y];
}

describe("APixelOverlay", () => {
    test("CreateCamera maps [0,w]×[0,h] (CSS px, bottom-left origin) to NDC [-1,1]² and sits at z = CAMERA_Z", () => {
        const cam = APixelOverlay.CreateCamera(800, 600);
        const [x0, y0] = ndc(cam, 0, 0);
        const [x1, y1] = ndc(cam, 800, 600);
        const [xm, ym] = ndc(cam, 400, 300);
        expect(x0).toBeCloseTo(-1);
        expect(y0).toBeCloseTo(-1);
        expect(x1).toBeCloseTo(1);
        expect(y1).toBeCloseTo(1);
        expect(xm).toBeCloseTo(0);
        expect(ym).toBeCloseTo(0);
        expect((cam.transform as any).position.z).toBeCloseTo(APixelOverlay.CAMERA_Z);
    });

    test("FitCamera refits to a new size, ignores non-positive sizes, and refreshes text textures", () => {
        const cam = APixelOverlay.CreateCamera(800, 600);
        const refresh = jest.spyOn(ATextTexture, "RefreshAll");
        try {
            APixelOverlay.FitCamera(cam, 400, 200);
            expect(ndc(cam, 400, 200)[0]).toBeCloseTo(1);
            expect(ndc(cam, 400, 200)[1]).toBeCloseTo(1);
            expect(refresh).toHaveBeenCalledTimes(1);
            APixelOverlay.FitCamera(cam, 0, 100);
            APixelOverlay.FitCamera(cam, -5, 100);
            expect(ndc(cam, 400, 200)[0]).toBeCloseTo(1);
            expect(refresh).toHaveBeenCalledTimes(1);
        } finally {
            refresh.mockRestore();
        }
    });

    test("AddToSceneModel creates the graph, adds the camera to it, and registers the camera key", () => {
        const model = new TestSceneModel();
        const cam = APixelOverlay.AddToSceneModel(model, "HUD", "HUD_CAMERA", 640, 480);
        expect(model.getModelGraph("HUD")).toBeDefined();
        expect(cam.parent).toBe(model.getModelGraph("HUD"));
        expect(model.getCameraModel("HUD_CAMERA")).toBe(cam);
        expect(ndc(cam, 640, 480)[0]).toBeCloseTo(1);
        // A second overlay can reuse the graph.
        const cam2 = APixelOverlay.AddToSceneModel(model, "HUD", "HUD_CAMERA_2");
        expect(cam2.parent).toBe(model.getModelGraph("HUD"));
    });

    test("PassParams: display-only overlay defaults, with overrides", () => {
        const cam = APixelOverlay.CreateCamera(10, 10);
        const view: any = {};
        const p = APixelOverlay.PassParams("hud", view, cam);
        expect(p).toEqual({name: "hud", sceneView: view, cameraModel: cam, clearColor: false, clearDepth: true, interactive: false});
        const q = APixelOverlay.PassParams("hud", view, cam, {clearColor: true, interactive: true});
        expect(q.clearColor).toBe(true);
        expect(q.interactive).toBe(true);
    });
});
