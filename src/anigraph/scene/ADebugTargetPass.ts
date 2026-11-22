/**
 * @file {@link ADebugTargetPass}: the render-target debug view's pass. It draws any render target's color texture, or
 * its depth texture (linearized), over the canvas or in an inset. Turn it on for a scene with
 * `AGLSceneController.enableRenderTargetDebugView()`, which also adds the control-panel dropdown.
 */
import * as THREE from "three";
import {AFullScreenPass} from "./AFullScreenPass";
import type {ARenderTarget} from "../rendering/target/ARenderTarget";

/** What the debug view shows: a target's color texture, or its depth texture. */
export type ADebugTargetKind = "color" | "depth";

/** A debug-view source: a target and which of its textures to show. */
export interface ADebugTargetSource {
    target: ARenderTarget;
    kind: ADebugTargetKind;
}

/** Where the debug view draws: over the whole canvas, or in an inset in the bottom-right corner. */
export type ADebugTargetLayout = "full" | "inset";

/** The normalized viewport of the inset layout (bottom-right corner, a third of the canvas). */
export const DEBUG_TARGET_INSET_VIEWPORT: [number, number, number, number] = [0.65, 0.02, 0.33, 0.33];

const DEBUG_VERTEX_SHADER = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// mode 0: color * exposure. mode 1: depth, converted from the [0,1] depth buffer to eye-space distance with the
// writing camera's projection terms (p10 = projectionMatrix[2][2], p14 = projectionMatrix[3][2]), then mapped so
// near -> black and far -> white, times exposure (with a distant far plane, nearby geometry is nearly black at
// exposure 1; raise exposure to spread it out).
const DEBUG_FRAGMENT_SHADER = `
uniform sampler2D srcMap;
uniform int mode;
uniform float exposure;
uniform float p10;
uniform float p14;
uniform bool perspective;
uniform float nearDist;
uniform float farDist;
varying vec2 vUv;
void main() {
    vec4 c = texture2D(srcMap, vUv);
    if (mode == 1) {
        float zNdc = c.r * 2.0 - 1.0;
        float zEye = perspective ? (-p14 / (zNdc + p10)) : ((zNdc - p14) / p10);
        float dist = -zEye;
        float v = clamp(exposure * (dist - nearDist) / max(farDist - nearDist, 1e-6), 0.0, 1.0);
        gl_FragColor = vec4(vec3(v), 1.0);
    } else {
        gl_FragColor = vec4(clamp(c.rgb * exposure, 0.0, 1.0), 1.0);
    }
}
`;

/**
 * Near and far distances, and the depth-conversion terms, for a Three.js camera's projection matrix. Works for
 * perspective and orthographic projections in Three.js's convention (camera looks down -z, NDC z in [-1, 1]).
 */
export function DepthTermsForProjection(projection: THREE.Matrix4): { p10: number, p14: number, perspective: boolean, near: number, far: number } {
    const e = projection.elements;
    const p10 = e[10], p14 = e[14];
    const perspective = Math.abs(e[11]) > 1e-9;
    let near: number, far: number;
    if (perspective) {
        near = p14 / (p10 - 1);
        far = p14 / (p10 + 1);
    } else {
        near = (p14 + 1) / p10;
        far = (p14 - 1) / p10;
    }
    return {p10, p14, perspective, near, far};
}

/**
 * Draws one render target's color texture (scaled by `exposure`, because float targets can hold values outside
 * [0, 1]) or its depth texture (linearized with `depthCamera`'s projection, so near is black and far is white;
 * raw depth is nonlinear and bunched up near 1, so it would look almost white). Always drawn to the canvas, last, and
 * never interactive. Created by `AGLSceneController.enableRenderTargetDebugView()`.
 */
export class ADebugTargetPass extends AFullScreenPass {
    /** What to show, or `undefined` for nothing (the pass is then also invisible). */
    protected _source: ADebugTargetSource | undefined = undefined;
    /** Multiplier for display: color is multiplied by it, and so is linearized depth (distance from the near plane as
     * a fraction of the near-far range), so raising it brightens nearby geometry when the far plane is distant. */
    exposure: number = 1;
    /** The camera whose projection linearizes depth. If unset, depth is shown raw. */
    depthCamera: THREE.Camera | undefined = undefined;
    protected _layout: ADebugTargetLayout = "full";

    constructor(name: string = "renderTargetDebug") {
        const material = new THREE.ShaderMaterial({
            vertexShader: DEBUG_VERTEX_SHADER,
            fragmentShader: DEBUG_FRAGMENT_SHADER,
            uniforms: {
                srcMap: {value: null},
                mode: {value: 0},
                exposure: {value: 1},
                p10: {value: -1},
                p14: {value: -2},
                perspective: {value: true},
                nearDist: {value: 0.1},
                farDist: {value: 100},
            },
            depthTest: false,
            depthWrite: false,
        });
        super({name, material, visible: false, interactive: false});
    }

    /** The Three.js material (its uniforms are set each frame from this pass's settings). */
    get shaderMaterial(): THREE.ShaderMaterial {
        return this.material as THREE.ShaderMaterial;
    }

    /** What the pass shows, or `undefined`. */
    get source(): ADebugTargetSource | undefined {
        return this._source;
    }

    /** Sets what to show (or `undefined` to show nothing); the pass is visible exactly when there is a source. */
    setSource(source: ADebugTargetSource | undefined): void {
        this._source = source;
        this.visible = source !== undefined;
    }

    get layout(): ADebugTargetLayout {
        return this._layout;
    }

    /** Full canvas, or an inset in the bottom-right corner (see {@link DEBUG_TARGET_INSET_VIEWPORT}). */
    setLayout(layout: ADebugTargetLayout): void {
        this._layout = layout;
        this.viewport = layout === "inset" ? [...DEBUG_TARGET_INSET_VIEWPORT] : [0, 0, 1, 1];
        this.clearColor = true;
        this.clearDepth = true;
    }

    /** Updates the shader's uniforms from the current source and settings. Called by `render` before each draw. */
    updateUniforms(): void {
        const u = this.shaderMaterial.uniforms;
        const src = this._source;
        if (!src) {
            u.srcMap.value = null;
            return;
        }
        const tex = src.kind === "depth" ? src.target.depthTexture : src.target.targetTexture;
        u.srcMap.value = tex?.threejs ?? null;
        u.mode.value = src.kind === "depth" ? 1 : 0;
        u.exposure.value = this.exposure;
        if (src.kind === "depth") {
            if (this.depthCamera) {
                this.depthCamera.updateMatrixWorld();
                const t = DepthTermsForProjection(this.depthCamera.projectionMatrix);
                u.p10.value = t.p10;
                u.p14.value = t.p14;
                u.perspective.value = t.perspective;
                u.nearDist.value = t.near;
                u.farDist.value = t.far;
            } else {
                // No camera: show the raw [0,1] depth (an orthographic identity mapping of [-1,1] onto [0,1]).
                u.p10.value = -1;
                u.p14.value = 0;
                u.perspective.value = false;
                u.nearDist.value = -1;
                u.farDist.value = 1;
            }
        }
    }

    beforeRender(controller: any): void {
        super.beforeRender(controller);
        this.updateUniforms();
    }
}
