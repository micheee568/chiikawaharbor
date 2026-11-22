import * as THREE from "three";

/**
 * For each lit `THREE.ShaderMaterial`, the renderer that last wired its light uniforms to its own light state.
 * Weak, so it never keeps a material alive.
 */
const _lastWiredBy = new WeakMap<THREE.Material, THREE.WebGLRenderer>();

/**
 * Makes `renderer` light the shader materials in `scene` with its own lights, even when another renderer (another
 * render window) also draws those materials. Call it right before `renderer.render(scene, camera)`;
 * `ARenderPass.render` does.
 *
 * Why it's needed (three.js r142): a `ShaderMaterial`'s uniforms object is `material.uniforms` itself, shared by every
 * renderer. When a renderer first builds the material's program (or its light setup changes), it points the light
 * uniforms (`pointLights`, `ambientLightColor`, ...) at *its own* light state, and after that it skips the rewiring
 * as long as its own cached `lightsStateVersion` matches. So with two Three.js windows drawing the same material,
 * whichever renderer wired it last lights it in both windows: lights in the wrong camera's view space, or none at all.
 * Which one wins depends on draw order, so it can show up after unrelated changes.
 *
 * The fix: when a lit shader material was last wired by a different renderer, reset this renderer's cached
 * `lightsStateVersion` for it. three.js then rewires the material to this renderer's lights before drawing it (the
 * compiled program is reused). With a single renderer, nothing is ever reset; the only cost is walking the scene.
 */
export function RewireSharedLightUniforms(renderer: THREE.WebGLRenderer, scene: THREE.Object3D): void {
    // Skip stand-ins (e.g. test doubles) that aren't a three.js scene and renderer.
    if (typeof (scene as any)?.traverseVisible !== "function" || typeof (renderer as any)?.properties?.get !== "function") {
        return;
    }
    scene.traverseVisible((object: THREE.Object3D) => {
        const materials = (object as any).material as THREE.Material | THREE.Material[] | undefined;
        if (!materials) return;
        for (const material of Array.isArray(materials) ? materials : [materials]) {
            if (!(material as any).isShaderMaterial || !(material as any).lights) continue;
            const lastRenderer = _lastWiredBy.get(material);
            if (lastRenderer === renderer) continue;
            if (lastRenderer !== undefined) {
                // Not this renderer's lights: make three.js rewire them for this renderer (see above).
                (renderer.properties.get(material) as any).lightsStateVersion = -1;
            }
            _lastWiredBy.set(material, renderer);
        }
    });
}
