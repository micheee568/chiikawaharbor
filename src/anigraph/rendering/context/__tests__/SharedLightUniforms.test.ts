/**
 * `RewireSharedLightUniforms`: when two renderers (two Three.js windows) draw the same lit shader material, each one
 * makes three.js rewire the material's shared light uniforms to its own lights before drawing. Uses stand-in renderers
 * (only `properties.get` is needed); no WebGL.
 */
import * as THREE from "three";
import {RewireSharedLightUniforms} from "../SharedLightUniforms";

/** A stand-in renderer with its own per-material properties, like `WebGLRenderer.properties`. */
function fakeRenderer() {
    const props = new Map<THREE.Material, any>();
    const get = (m: THREE.Material) => {
        if (!props.has(m)) props.set(m, {lightsStateVersion: 7});
        return props.get(m);
    };
    return {renderer: {properties: {get}} as unknown as THREE.WebGLRenderer, get};
}

function sceneWith(material: THREE.Material) {
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BufferGeometry(), material));
    return scene;
}

describe("RewireSharedLightUniforms", () => {
    test("one renderer drawing a material again and again never forces a rewire", () => {
        const lit = new THREE.ShaderMaterial({lights: true, uniforms: {}});
        const scene = sceneWith(lit);
        const a = fakeRenderer();
        for (let i = 0; i < 3; i++) RewireSharedLightUniforms(a.renderer, scene);
        expect(a.get(lit).lightsStateVersion).toBe(7);
    });

    test("alternating renderers each force a rewire of the shared material for themselves", () => {
        const lit = new THREE.ShaderMaterial({lights: true, uniforms: {}});
        const scene = sceneWith(lit);
        const a = fakeRenderer(), b = fakeRenderer();
        RewireSharedLightUniforms(a.renderer, scene);
        expect(a.get(lit).lightsStateVersion).toBe(7);
        RewireSharedLightUniforms(b.renderer, scene);   // A wired it last
        expect(b.get(lit).lightsStateVersion).toBe(-1);
        a.get(lit).lightsStateVersion = 7;
        RewireSharedLightUniforms(a.renderer, scene);   // B wired it last
        expect(a.get(lit).lightsStateVersion).toBe(-1);
    });

    test("unlit and non-shader materials are left alone", () => {
        const unlit = new THREE.ShaderMaterial({lights: false, uniforms: {}});
        const basic = new THREE.MeshBasicMaterial();
        const scene = sceneWith(unlit);
        scene.add(new THREE.Mesh(new THREE.BufferGeometry(), basic));
        const a = fakeRenderer(), b = fakeRenderer();
        RewireSharedLightUniforms(a.renderer, scene);
        RewireSharedLightUniforms(b.renderer, scene);
        expect(b.get(unlit).lightsStateVersion).toBe(7);
        expect(b.get(basic).lightsStateVersion).toBe(7);
    });
});
