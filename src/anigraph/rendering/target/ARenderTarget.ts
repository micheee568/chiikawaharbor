import {AObject, ALabel} from "../../base";
import * as THREE from "three";
import {ATexture} from "../ATexture";
import type {WebGLRenderTargetOptions} from "three/src/renderers/WebGLRenderTarget";
import {RenderTargetInterface} from "../../scene";


/**
 * How a managed {@link ARenderTarget} is sized: `scale` times the canvas's drawing-buffer size (its CSS size times
 * `devicePixelRatio`). `AGLSceneController` resizes managed targets when the canvas changes size.
 */
export interface ARenderTargetSizeMode {
    /** Fraction of the canvas's drawing-buffer size. `1` is full resolution; `0.5` is half resolution. */
    scale: number;
}

/**
 * An offscreen render target: wraps a `THREE.WebGLRenderTarget` so a scene can be rendered into a texture
 * (`targetTexture`) instead of the screen, e.g. for multi-pass effects. Defaults to a float RGBA color buffer with
 * linear filtering (no mipmaps); call `addDepthTexture()` (or `withDepth()`) to also get a depth texture.
 *
 * A target is either fixed-size (the default) or **managed** (`sizeMode` set, e.g. `{scale: 1}`): a managed target
 * follows the canvas's drawing-buffer size, and the scene controller resizes it when the window changes size. Create
 * targets for a scene with `AGLSceneController.addRenderTarget(name, options)`, so they have names (for
 * `getRenderTarget(name)` and the render-target debug view) and are freed with the scene.
 *
 * `render` and `useAsRenderTarget` leave the renderer pointed at this target. Call
 * `renderer.setRenderTarget(null)` to draw to the screen again. Render passes (`ARenderPass`) switch targets
 * through `AGLSceneController.setCurrentRenderTarget` instead, which keeps `currentRenderTarget` accurate.
 */
@ALabel("ARenderTarget")
export class ARenderTarget extends AObject implements RenderTargetInterface{
    name!: string;
    _target: THREE.WebGLRenderTarget | null = null;
    _targetTexture!:ATexture;
    _depthTexture:ATexture|undefined;
    /** Set for a managed target (sized from the canvas); `undefined` for a fixed-size target. */
    sizeMode?: ARenderTargetSizeMode;
    protected _disposed:boolean=false;

    /** Whether this target follows the canvas size (see {@link ARenderTargetSizeMode}). */
    get isManaged(){
        return this.sizeMode !== undefined;
    }

    /** Whether `dispose()`/`release()` has been called. */
    get isDisposed(){
        return this._disposed;
    }

    /**
     * Resizes the target (and its depth texture, if it has one) to `width` × `height` pixels. Does nothing if the
     * size is unchanged. Three.js frees the old GPU buffers and allocates new ones the next time the target is
     * drawn to; the color and depth textures keep their identity, so materials that sample them stay bound.
     */
    setSize(width:number, height:number){
        width = Math.max(1, Math.floor(width));
        height = Math.max(1, Math.floor(height));
        if(this.target && (this.target.width !== width || this.target.height !== height)){
            this.target.setSize(width, height);
        }
    }

    /**
     * For a managed target, resizes it to `sizeMode.scale` times the given drawing-buffer size. Returns whether the
     * size changed. Does nothing (and returns `false`) for a fixed-size target.
     */
    resizeToDrawingBuffer(drawingBufferWidth:number, drawingBufferHeight:number):boolean{
        if(!this.sizeMode || !this.target){return false;}
        const w = Math.max(1, Math.floor(drawingBufferWidth*this.sizeMode.scale));
        const h = Math.max(1, Math.floor(drawingBufferHeight*this.sizeMode.scale));
        if(w === this.target.width && h === this.target.height){return false;}
        this.setSize(w, h);
        return true;
    }


    /** Frees the GPU render target and releases this object. Same as `dispose()`. */
    release() {
        this.dispose();
    }

    /** Makes `renderer` draw into this target. */
    useAsRenderTarget(renderer: THREE.WebGLRenderer){
        renderer.setRenderTarget(this.target);
    }

    /** Renders `scene` from `camera` into this target. */
    render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
        this.useAsRenderTarget(renderer);
        renderer.render(scene, camera);
    }

    /** The wrapped `THREE.WebGLRenderTarget`. Setting it also wraps the new target's texture as `targetTexture`. */
    get target() {
        return this._target;
    }

    /** Width in pixels. */
    get width(){
        return this.target?.width;
    }
    /** Height in pixels. */
    get height(){
        return this.target?.height;
    }

    /** The color texture rendered into, usable as a texture in other materials. */
    get targetTexture(){
        return this._targetTexture;
    }

    /** The depth texture, if `addDepthTexture()` was called. */
    get depthTexture(){
        return this._depthTexture;
    }

    set target(target: THREE.WebGLRenderTarget | null) {
        this._target = target;
        if (this._target) {
            this._targetTexture = new ATexture(this._target.texture);
        }
    }

    /** Creates a target with a float RGBA color buffer. Same as `CreateFloatRGBA`. */
    static CreateFloatRGBATarget(width:number, height:number){
        return ARenderTarget.CreateFloatRGBA(width, height);
    }

    /** Creates a target with a float RGBA color buffer (the default format; good for depth, HDR, and data). */
    static CreateFloatRGBA(width:number, height:number){
        return new ARenderTarget(width, height, {
            format: THREE.RGBAFormat,
            type: THREE.FloatType,
        })
    }

    /** Creates a target with an 8-bit RGBA color buffer (a quarter of the memory of float; enough for most color
     * post-processing). */
    static CreateRGBA8(width:number, height:number){
        return new ARenderTarget(width, height, {
            format: THREE.RGBAFormat,
            type: THREE.UnsignedByteType,
        })
    }

    /** @param options Three.js render target options, which override the defaults (float RGBA, linear filtering) */
    constructor(width:number, height:number, options?:WebGLRenderTargetOptions) {
        super();
        // minFilter is LinearFilter, not a mipmap filter: a render target's texture changes every frame, and
        // regenerating mipmaps for it each time is slow.
        let defaultOptions:WebGLRenderTargetOptions = {
            format: THREE.RGBAFormat,
            type: THREE.FloatType,
            magFilter: THREE.LinearFilter,
            minFilter: THREE.LinearFilter
        }
        let op = defaultOptions;
        if(options){
            op = {...op, ...options};
        }
        this.target = new THREE.WebGLRenderTarget(width, height, {...op});
        this.targetTexture.setMinFilter(op["minFilter"])
        this.targetTexture.setMagFilter(op["magFilter"]);
    }

    /** Adds a depth texture (if there isn't one yet) and returns this target, so it can be chained:
     * `ARenderTarget.CreateRGBA8(w, h).withDepth()`. */
    withDepth(){
        if(!this._depthTexture){
            this.addDepthTexture();
        }
        return this;
    }

    /** Whether the target has a depth texture (see `addDepthTexture`). */
    get hasDepth(){
        return this._depthTexture !== undefined;
    }

    /** Adds a float depth texture to the target (available as `depthTexture`). */
    addDepthTexture(){
        if(this.target) {
            this.target.depthTexture = new THREE.DepthTexture(this.target.width, this.target.height, THREE.FloatType);
            this._depthTexture = new ATexture(this.target.depthTexture);
        }
    }

    /**
     * Reads the target's pixels back to the CPU as a `Float32Array` of RGBA values (`width*height*4`), or returns
     * `undefined` if there is no target. Assumes a float RGBA target.
     */
    GetTargetPixels(renderer: THREE.WebGLRenderer) {
        let target = this.target;
        if (target === null) {
            return;
        }
        // let pixels = new Uint8Array(target.width * target.height * 4);
        let pixels = new Float32Array(target.width * target.height * 4)
        renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels);
        return pixels;
    }

    /** Frees the GPU render target and releases this object (see `AObject.release`). Safe to call more than once. */
    dispose() {
        if(this._disposed){return;}
        this._disposed = true;
        if (this.target) {
            this.target.dispose();
        }
        super.release();
    }





}
