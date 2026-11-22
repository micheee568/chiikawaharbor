/**
 * Tests for `AFullScreenPass` (a pass that draws one material over its viewport) and `ADebugTargetPass` (the
 * render-target debug view's pass), including the depth-linearization terms the debug shader uses.
 */
// Import order matters: see the note in RenderMatrix.test.ts.
import {AMeshModel2D} from "../nodes/2d/mesh2d/AMeshModel2D";
import * as THREE from "three";
import {AFullScreenPass} from "../AFullScreenPass";
import {ADebugTargetPass, DepthTermsForProjection, DEBUG_TARGET_INSET_VIEWPORT} from "../ADebugTargetPass";
import {ARenderTarget} from "../../rendering/target/ARenderTarget";

new AMeshModel2D(); // priming reference only.

describe("AFullScreenPass", () => {
    test("builds a raw scene with one NDC-covering quad and an ortho camera, is not interactive, and binds inputs on its material", () => {
        const material = new THREE.ShaderMaterial({uniforms: {}});
        const target = ARenderTarget.CreateRGBA8(4, 4);
        const pass = new AFullScreenPass({name: "post", material, inputs: {input: target}});
        expect(pass.drawsSceneView).toBe(false);
        expect(pass.interactive).toBe(false);
        const scene = pass.getThreeJSScene();
        expect(scene.children).toEqual([pass.quad]);
        expect(pass.quad.material).toBe(material);
        const box = new THREE.Box3().setFromObject(pass.quad);
        expect([box.min.x, box.min.y, box.max.x, box.max.y]).toEqual([-1, -1, 1, 1]);
        expect(pass.getThreeJSCamera({} as any)).toBeInstanceOf(THREE.OrthographicCamera);
        pass.bindInputs();
        expect(material.uniforms.inputMap.value).toBe(target.targetTexture.threejs);
    });

    test("with an AniGraph-style material (has setTexture), inputs go through setTexture and the quad uses its threejs material", () => {
        const threeMat = new THREE.ShaderMaterial();
        const calls: any[] = [];
        const aMaterial: any = {threejs: threeMat, setTexture: (n: string, t: any) => calls.push([n, t])};
        const target = ARenderTarget.CreateRGBA8(4, 4);
        const pass = new AFullScreenPass({name: "post", material: aMaterial, inputs: {input: target}});
        expect(pass.quad.material).toBe(threeMat);
        pass.bindInputs();
        expect(calls).toEqual([["input", target.targetTexture]]);
    });
});

describe("DepthTermsForProjection", () => {
    test("recovers near/far from a perspective projection, and the shader's formula recovers eye distance", () => {
        const cam = new THREE.PerspectiveCamera(60, 1.5, 0.5, 40);
        cam.updateProjectionMatrix();
        const t = DepthTermsForProjection(cam.projectionMatrix);
        expect(t.perspective).toBe(true);
        expect(t.near).toBeCloseTo(0.5, 5);
        expect(t.far).toBeCloseTo(40, 3);
        // A point 10 units in front of the camera: project, convert NDC z to the [0,1] depth buffer value, invert.
        const p = new THREE.Vector4(0, 0, -10, 1).applyMatrix4(cam.projectionMatrix);
        const depth01 = (p.z / p.w) * 0.5 + 0.5;
        const zNdc = depth01 * 2 - 1;
        const dist = t.p14 / (zNdc + t.p10);
        expect(dist).toBeCloseTo(10, 4);
    });

    test("recovers near/far from an orthographic projection", () => {
        const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 2, 12);
        cam.updateProjectionMatrix();
        const t = DepthTermsForProjection(cam.projectionMatrix);
        expect(t.perspective).toBe(false);
        expect(t.near).toBeCloseTo(2, 6);
        expect(t.far).toBeCloseTo(12, 6);
    });
});

describe("ADebugTargetPass", () => {
    test("starts invisible and non-interactive; setSource shows a target's color or depth; layout switches the viewport", () => {
        const pass = new ADebugTargetPass();
        expect(pass.visible).toBe(false);
        expect(pass.interactive).toBe(false);
        const rt = ARenderTarget.CreateRGBA8(4, 4).withDepth();
        pass.setSource({target: rt, kind: "color"});
        pass.exposure = 2;
        pass.updateUniforms();
        const u = pass.shaderMaterial.uniforms;
        expect(pass.visible).toBe(true);
        expect(u.srcMap.value).toBe(rt.targetTexture.threejs);
        expect(u.mode.value).toBe(0);
        expect(u.exposure.value).toBe(2);
        const cam = new THREE.PerspectiveCamera(60, 1, 1, 50);
        cam.updateProjectionMatrix();
        pass.depthCamera = cam;
        pass.setSource({target: rt, kind: "depth"});
        pass.updateUniforms();
        expect(u.srcMap.value).toBe(rt.depthTexture!.threejs);
        expect(u.mode.value).toBe(1);
        expect(u.nearDist.value).toBeCloseTo(1, 5);
        expect(u.farDist.value).toBeCloseTo(50, 3);
        pass.setLayout("inset");
        expect(pass.viewport).toEqual(DEBUG_TARGET_INSET_VIEWPORT);
        pass.setLayout("full");
        expect(pass.viewport).toEqual([0, 0, 1, 1]);
        pass.setSource(undefined);
        expect(pass.visible).toBe(false);
    });
});
