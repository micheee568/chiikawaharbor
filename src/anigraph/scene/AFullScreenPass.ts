/**
 * @file {@link AFullScreenPass}: a render pass that draws one material over its whole viewport, for post-processing
 * and other image-space effects.
 */
import * as THREE from "three";
import {ARenderPass} from "./ARenderPass";
import type {ARenderPassHook, ARenderPassInput, ARenderPassTarget} from "./ARenderPass";
import type {AMaterial} from "../rendering/material/AMaterial";

/** A material a full-screen pass can draw with: an AniGraph material (e.g. an `AShaderMaterial`) or a raw
 * `THREE.Material`. */
export type AFullScreenPassMaterial = AMaterial | THREE.Material;

/** Settings for a new {@link AFullScreenPass}. */
export interface AFullScreenPassParams {
    /** Unique pass name (see `ARenderPassParams.name`). */
    name: string;
    /** The material drawn over the viewport. Its vertex shader receives a quad whose corners are at NDC (±1, ±1)
     * with `uv` from (0, 0) at the bottom left to (1, 1) at the top right, drawn through an orthographic camera
     * that maps it exactly onto the viewport (so the usual `projectionMatrix * modelViewMatrix * vec4(position, 1)`
     * works, and so does using `position.xy` directly). */
    material: AFullScreenPassMaterial;
    /** Textures to bind on `material` before every draw (see `ARenderPassParams.inputs`), e.g.
     * `{input: sceneTarget, inputDepth: sceneTarget.depthTexture}`. */
    inputs?: { [name: string]: ARenderPassInput };
    /** Normalized viewport (see `ARenderPassParams.viewport`). Default: the whole canvas or target. */
    viewport?: [number, number, number, number];
    /** Draw into this target instead of the canvas (for chaining effects). */
    renderTarget?: ARenderPassTarget | null;
    /** Default `true`. */
    clearColor?: boolean;
    /** Default `true`. */
    clearDepth?: boolean;
    /** Default `true`. */
    visible?: boolean;
    /** Default `false`: a full-screen pass is display-only, so cursor events reach the pass under it. */
    interactive?: boolean;
    beforeRender?: ARenderPassHook;
    afterRender?: ARenderPassHook;
    /** Swap a ping-pong `renderTarget` after drawing. */
    autoSwap?: boolean;
}

/**
 * A render pass that draws a single material over its whole viewport: the standard post-processing pass. It builds
 * its own scene (one quad) and orthographic camera, binds its `inputs` on its material every frame, and is not
 * interactive by default.
 * @example
 * const sceneTarget = this.addRenderTarget("scene", {depth: true});   // managed: follows the canvas size
 * this.mainRenderPass.renderTarget = sceneTarget;                     // draw the scene offscreen
 * this.addRenderPass(new AFullScreenPass({
 *     name: "post",
 *     material: postMaterial,
 *     inputs: {input: sceneTarget, inputDepth: sceneTarget.depthTexture},
 * }));
 */
export class AFullScreenPass extends ARenderPass {
    /** The material drawn over the viewport. */
    readonly material: AFullScreenPassMaterial;
    /** The quad (a 2×2 plane at the origin, facing +z). */
    readonly quad: THREE.Mesh;
    protected _fullScreenScene: THREE.Scene;
    protected _fullScreenCamera: THREE.OrthographicCamera;

    constructor(params: AFullScreenPassParams) {
        const threeMaterial = AFullScreenPass.ThreeJSMaterial(params.material);
        const quad = AFullScreenPass.CreateFullScreenQuadMesh(threeMaterial);
        const scene = new THREE.Scene();
        scene.add(quad);
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
        super({
            name: params.name,
            scene: scene,
            camera: camera,
            viewport: params.viewport,
            renderTarget: params.renderTarget,
            clearColor: params.clearColor,
            clearDepth: params.clearDepth,
            visible: params.visible,
            interactive: params.interactive ?? false,
            beforeRender: params.beforeRender,
            afterRender: params.afterRender,
            autoSwap: params.autoSwap,
            inputs: params.inputs,
            inputMaterial: AFullScreenPass._IsAMaterial(params.material) ? params.material : threeMaterial as THREE.ShaderMaterial,
        });
        this.material = params.material;
        this.quad = quad;
        this._fullScreenScene = scene;
        this._fullScreenCamera = camera;
    }

    /** Returns the Three.js material for `material` (its `threejs` for an AniGraph material). */
    static ThreeJSMaterial(material: AFullScreenPassMaterial): THREE.Material {
        return AFullScreenPass._IsAMaterial(material) ? (material as AMaterial).threejs as THREE.Material : material as THREE.Material;
    }

    protected static _IsAMaterial(material: AFullScreenPassMaterial): material is AMaterial {
        return !(material instanceof THREE.Material) && (material as any).threejs !== undefined;
    }

    /**
     * Creates a quad mesh that covers NDC (a 2×2 plane at the origin facing +z, `uv` (0,0) at the bottom left), with
     * frustum culling off. Shared by every full-screen pass; use it directly to build your own image-space scene.
     */
    static CreateFullScreenQuadMesh(material: THREE.Material): THREE.Mesh {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
        mesh.frustumCulled = false;
        return mesh;
    }

    /** Frees the quad's geometry. The material belongs to the caller and is not disposed. */
    dispose(): void {
        this.quad.geometry.dispose();
    }
}
