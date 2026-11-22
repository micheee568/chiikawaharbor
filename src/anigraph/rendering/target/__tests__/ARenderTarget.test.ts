/**
 * Tests for `ARenderTarget`:
 * - `release()` frees the render target instead of throwing.
 * - the default `minFilter` and `magFilter` are both `LinearFilter` (`setMagFilter` does not overwrite `minFilter`).
 */
import * as THREE from "three";
import {AMeshModel2D} from "../../../";
import {ARenderTarget} from "../ARenderTarget";

new AMeshModel2D(); // priming reference to avoid circular-import errors (see RenderMatrix.test.ts in scene/__tests__).

describe("ARenderTarget", () => {
    test("release() disposes the target and does not throw", () => {
        const rt = new ARenderTarget(4, 4);
        const disposeSpy = jest.spyOn(rt.target as THREE.WebGLRenderTarget, "dispose");
        expect(() => rt.release()).not.toThrow();
        expect(disposeSpy).toHaveBeenCalled();
    });

    test("default filters: minFilter and magFilter are LinearFilter", () => {
        const rt = ARenderTarget.CreateFloatRGBATarget(4, 4);
        expect(rt.targetTexture.threejs.minFilter).toBe(THREE.LinearFilter);
        expect(rt.targetTexture.threejs.magFilter).toBe(THREE.LinearFilter);
    });

    test("explicit filters are kept", () => {
        const rt = new ARenderTarget(4, 4, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter});
        expect(rt.targetTexture.threejs.minFilter).toBe(THREE.NearestFilter);
        expect(rt.targetTexture.threejs.magFilter).toBe(THREE.NearestFilter);
    });
});

describe("ARenderTarget sizing, formats, and depth (Nov 2026 multi-pass update)", () => {
    test("CreateRGBA8 is 8-bit; CreateFloatRGBA (and the default) is float", () => {
        expect(ARenderTarget.CreateRGBA8(4, 4).target!.texture.type).toBe(THREE.UnsignedByteType);
        expect(ARenderTarget.CreateFloatRGBA(4, 4).target!.texture.type).toBe(THREE.FloatType);
        expect(new ARenderTarget(4, 4).target!.texture.type).toBe(THREE.FloatType);
    });

    test("withDepth adds a depth texture once and chains", () => {
        const rt = ARenderTarget.CreateRGBA8(4, 4);
        expect(rt.hasDepth).toBe(false);
        expect(rt.withDepth()).toBe(rt);
        const depth = rt.depthTexture;
        rt.withDepth();
        expect(rt.depthTexture).toBe(depth);
        expect(rt.hasDepth).toBe(true);
    });

    test("setSize resizes the target and keeps the texture wrappers (so bound materials stay bound)", () => {
        const rt = new ARenderTarget(4, 4).withDepth();
        const color = rt.targetTexture, depth = rt.depthTexture;
        rt.setSize(10, 6);
        expect([rt.width, rt.height]).toEqual([10, 6]);
        expect(rt.targetTexture).toBe(color);
        expect(rt.depthTexture).toBe(depth);
    });

    test("a managed target resizes to scale × the drawing buffer; a fixed one ignores resizeToDrawingBuffer", () => {
        const managed = new ARenderTarget(1, 1);
        managed.sizeMode = {scale: 0.5};
        expect(managed.resizeToDrawingBuffer(800, 600)).toBe(true);
        expect([managed.width, managed.height]).toEqual([400, 300]);
        expect(managed.resizeToDrawingBuffer(800, 600)).toBe(false);
        const fixed = new ARenderTarget(5, 5);
        expect(fixed.resizeToDrawingBuffer(800, 600)).toBe(false);
        expect([fixed.width, fixed.height]).toEqual([5, 5]);
    });

    test("dispose is safe to call twice", () => {
        const rt = new ARenderTarget(4, 4);
        rt.dispose();
        expect(rt.isDisposed).toBe(true);
        expect(() => rt.dispose()).not.toThrow();
    });
});
