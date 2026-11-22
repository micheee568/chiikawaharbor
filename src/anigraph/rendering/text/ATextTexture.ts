import * as THREE from "three";
import {ref} from "valtio/vanilla";
import {AObjectState, ASerializable} from "../../base";
import {ATexture} from "../ATexture";
import {AShaderModel} from "../material/AShaderModel";
import {AShaderMaterial} from "../material/AShaderMaterial";
import {ShaderManager} from "../material/ShaderManager";
import {AssetManager} from "../../fileio/AAssetManager";
import type {ATextStyle, ATextStyleResolved} from "./ATextStyle";
import {DEFAULT_TEXT_STYLE, ResolveTextStyle} from "./ATextStyle";

/** The name the text shader and its material model are registered under. */
export const TEXT_SHADER_NAME = "ATextTexture";

const TEXT_VERTEX_SHADER = `
precision highp float;
precision highp int;
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xyz, 1.0);
}
`;

// The texture holds premultiplied color (ATextTexture sets premultiplyAlpha), so `alpha` scales the whole color.
const TEXT_FRAGMENT_SHADER = `
precision highp float;
precision highp int;
uniform sampler2D diffuseMap;
uniform float alpha;
varying vec2 vUv;
void main() {
    vec4 c = texture(diffuseMap, vUv) * alpha;
    if (c.a < 0.002) discard;
    gl_FragColor = c;
}
`;

let _textMaterialModel: AShaderModel | undefined;

/**
 * Returns the material model used by {@link ATextTexture.createMaterial}, creating and registering it (in
 * `AssetManager.materials`, under {@link TEXT_SHADER_NAME}) the first time. It is created lazily, not at import, to
 * stay out of the engine's module cycle.
 *
 * Its settings: unlit, transparent, double-sided, `depthWrite: false`, and `premultipliedAlpha: true` (so blending is
 * `ONE, ONE_MINUS_SRC_ALPHA`). The settings live in the model, so a material restored with `AMaterial.fromJSON` gets
 * them too.
 */
export function GetTextMaterialModel(): AShaderModel {
    if (_textMaterialModel === undefined) {
        if (!ShaderManager.GetShaderSource(TEXT_SHADER_NAME)) {
            ShaderManager.RegisterShaderSource(TEXT_SHADER_NAME, TEXT_VERTEX_SHADER, TEXT_FRAGMENT_SHADER);
        }
        const model = new AShaderModel(
            TEXT_SHADER_NAME,
            {
                lights: false,
                transparent: true,
                premultipliedAlpha: true,
                depthWrite: false,
                side: THREE.DoubleSide,
            },
            {alpha: {value: 1.0}},
        );
        model.name = TEXT_SHADER_NAME;
        // Register synchronously (setMaterialModel awaits the already-resolved source promise, i.e. a microtask).
        AssetManager.materials.materials[TEXT_SHADER_NAME] = model;
        _textMaterialModel = model;
    }
    return _textMaterialModel;
}

/** Live text textures, held weakly, so {@link ATextTexture.RefreshAll} can redraw them after a pixel-ratio change. */
const _liveTextures: Set<WeakRef<ATextTexture>> = new Set();
let _dprWatchInstalled = false;

/**
 * Watches for devicePixelRatio changes (e.g. dragging the window to another display, or browser zoom) and redraws
 * every live text texture. A `(resolution: Ndppx)` media query only matches one value, so it is re-armed after each
 * change. Does nothing without `window.matchMedia` (e.g. under jsdom).
 */
function _installDPRWatch() {
    if (_dprWatchInstalled || typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return;
    }
    _dprWatchInstalled = true;
    const arm = () => {
        const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
        const onChange = () => {
            if (typeof mq.removeEventListener === "function") {
                mq.removeEventListener("change", onChange);
            } else {
                mq.removeListener(onChange);
            }
            ATextTexture.RefreshAll();
            arm();
        };
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", onChange);
        } else {
            mq.addListener(onChange);
        }
    };
    arm();
}

/**
 * A texture that shows a line of text. It owns a `<canvas>`, draws the text into it with the 2D canvas API, and
 * wraps a `THREE.CanvasTexture` of that canvas, so it can be used anywhere an {@link ATexture} can (a material's
 * texture, a shader input, any geometry).
 *
 * ```ts
 * const label = new ATextTexture("p₀", {fontSize: 32, color: "#ffffff"});
 * const quad = AGraphicElement.CreateSimpleQuad(label.createMaterial());    // centered unit square
 * const fit = () => quad.setTransform(Mat4.Scale3D([0.2*label.aspect, 0.2, 1]));  // 0.2 world units tall
 * fit();
 * this.subscribe(label.onSizeChange(fit));     // the aspect changes when the text does
 * label.setText("p₁");
 * ```
 *
 * What it handles:
 * - **Sizing.** With no `fixedSize`, the canvas is fitted to the measured text plus padding each time it redraws, so
 *   its {@link aspect} changes with the text. {@link onSizeChange} fires when the canvas size changes. With
 *   `fixedSize`, the canvas never resizes (text that doesn't fit is clipped).
 * - **Sharpness.** The canvas is drawn at `fontSize × devicePixelRatio`. Pixel-ratio changes are picked up
 *   automatically (a media-query watch calls {@link RefreshAll}); {@link setDPR} overrides the ratio.
 * - **GPU storage.** A canvas that changes size needs a new GPU texture, not an upload into the old one: the texture
 *   is disposed (three.js re-allocates it on next use) before `needsUpdate`. The `ATexture` and `THREE.Texture`
 *   objects stay the same, so materials keep working.
 * - **Edges.** The texture is uploaded with premultiplied alpha (`premultiplyAlpha = true`), which avoids the dark
 *   fringe that linear filtering gives straight-alpha text. **Any material that shows it must blend premultiplied**
 *   (`ONE, ONE_MINUS_SRC_ALPHA`; in three.js, `premultipliedAlpha: true` with normal blending). {@link createMaterial}
 *   does this; the built-in `textured2D` material does not.
 * - **Wrapping and filtering.** Clamp to edge (the `ATexture` constructor sets repeat), linear filtering, no mipmaps
 *   (turn them on with {@link setMipmaps} for 3D labels that get small).
 * - **Color.** three.js r142 has no color management here: CSS (sRGB) colors are drawn into the canvas and sampled
 *   raw, so they come out as written. (A three.js upgrade that turns on color management will change this.) The text
 *   shader has no tint, so changing the color redraws the canvas.
 * - **No 2D context** (Jest/jsdom). The texture keeps its text and style but never draws. Its size is its `fixedSize`
 *   if it has one, and 1×1 (`aspect` 1) otherwise.
 * - **Saving.** The text and style are `@AObjectState`, and {@link fromJSON} redraws from them, so (unlike a plain
 *   in-memory `ATexture`) a text texture survives save and load.
 *
 * Fonts: a web font that hasn't loaded yet draws in a fallback font; call {@link redraw} once it has (e.g. after
 * `document.fonts.ready`).
 */
@ASerializable("ATextTexture")
export class ATextTexture extends ATexture {
    /** The event {@link onSizeChange} listens to. */
    static SIZE_CHANGED_EVENT = "ATextTextureSizeChanged";

    /** The text. Set it with {@link setText}. */
    @AObjectState _text!: string;
    /** The resolved style (plain JSON). Set it with {@link setStyle}. */
    @AObjectState _style!: ATextStyleResolved;

    protected _canvas!: HTMLCanvasElement;
    protected _ctx: CanvasRenderingContext2D | null | undefined;
    protected _drawKey: string = "";
    protected _dprOverride: number | undefined = undefined;
    protected _pixelSize: [number, number] = [1, 1];
    protected _weakSelf: WeakRef<ATextTexture> | undefined;

    /**
     * @param text the text to show (a single line)
     * @param style style settings; unset fields use {@link DEFAULT_TEXT_STYLE}
     * @param name optional texture name
     */
    constructor(text: string = "", style?: Partial<ATextStyle>, name?: string) {
        // `ref` keeps valtio from deep-copying the canvas element when the texture is put into reactive state (e.g. a
        // material's uniforms); under jsdom that copy walks the whole DOM and overflows the stack.
        const canvas = ref(document.createElement("canvas"));
        canvas.width = 1;
        canvas.height = 1;
        const texture = new THREE.CanvasTexture(canvas);
        super(texture, name);
        this._canvas = canvas;
        this._drawKey = "";
        this._dprOverride = undefined;
        this._pixelSize = [1, 1];
        this.setWrapToClamp();
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        texture.premultiplyAlpha = true;
        this._text = text;
        this._style = ResolveTextStyle(style);
        if (typeof WeakRef !== "undefined") {
            this._weakSelf = new WeakRef<ATextTexture>(this);
            _liveTextures.add(this._weakSelf);
        }
        _installDPRWatch();
        this._draw();
    }

    /** The canvas the text is drawn into. */
    get canvas(): HTMLCanvasElement {
        return this._canvas;
    }

    /** The wrapped texture, typed as a `CanvasTexture`. */
    get canvasTexture(): THREE.CanvasTexture {
        return this.threejs as THREE.CanvasTexture;
    }

    /** The text. */
    get text(): string {
        return this._text;
    }

    /** The resolved style (every field set; colors as CSS strings). */
    get style(): ATextStyleResolved {
        return this._style;
    }

    /** Sets the text and redraws if it changed. */
    setText(text: string) {
        if (text === this._text) {
            return;
        }
        this._text = text;
        this._draw();
    }

    /** Merges `style` into the current style and redraws if anything changed. */
    setStyle(style: Partial<ATextStyle>) {
        this._style = ResolveTextStyle(style, this._style);
        this._draw();
    }

    /** Width / height of the canvas (1 before anything is drawn, or without a 2D context). */
    get aspect(): number {
        return this._pixelSize[0] / this._pixelSize[1];
    }

    /** Canvas width in device pixels. */
    get pixelWidth(): number {
        return this._pixelSize[0];
    }

    /** Canvas height in device pixels. */
    get pixelHeight(): number {
        return this._pixelSize[1];
    }

    /** Canvas width in CSS pixels (`pixelWidth / dpr`): the size to draw it for pixel-exact overlays. */
    get cssWidth(): number {
        return this._pixelSize[0] / this.dpr;
    }

    /** Canvas height in CSS pixels (`pixelHeight / dpr`). */
    get cssHeight(): number {
        return this._pixelSize[1] / this.dpr;
    }

    /** The pixel ratio the text is drawn at: the {@link setDPR} override if set, otherwise `window.devicePixelRatio`. */
    get dpr(): number {
        if (this._dprOverride !== undefined) {
            return this._dprOverride;
        }
        return (typeof window !== "undefined" && window.devicePixelRatio) || 1;
    }

    /**
     * Overrides the pixel ratio the text is drawn at (`undefined` goes back to following `window.devicePixelRatio`),
     * and redraws if that changes anything. Useful for a texture drawn into a render target of a known resolution.
     */
    setDPR(dpr: number | undefined) {
        this._dprOverride = dpr;
        this._draw();
    }

    /** Texture width in pixels (the canvas width). */
    get width(): number {
        return this._pixelSize[0];
    }

    /** Texture height in pixels (the canvas height). */
    get height(): number {
        return this._pixelSize[1];
    }

    /** Turns mipmaps (and trilinear minification) on or off. Off by default; on helps 3D labels that get small. */
    setMipmaps(on: boolean) {
        const tex = this.canvasTexture;
        tex.generateMipmaps = on;
        tex.minFilter = on ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
        tex.needsUpdate = true;
    }

    /**
     * Adds a callback that runs when the canvas size (and so possibly the {@link aspect}) changes, not when only the
     * content does. It is called with this texture.
     * @returns an active callback switch: pass it to a view's or model's `subscribe(...)` so it is removed with it, or
     * call `deactivate()` on it.
     */
    onSizeChange(callback: (texture: ATextTexture) => void, handle?: string) {
        return this.addEventListener(ATextTexture.SIZE_CHANGED_EVENT, callback, handle);
    }

    /** Redraws even if nothing changed (e.g. after a web font finishes loading). */
    redraw() {
        this._draw(true);
    }

    /**
     * Creates a material that shows this texture correctly: the engine's text shader (unlit, premultiplied blending,
     * transparent, double-sided, `depthWrite: false`), with this texture as its `diffuse` texture. Its `alpha` uniform
     * fades the whole label (`material.setUniform("alpha", 0.5)`).
     */
    createMaterial(): AShaderMaterial {
        const material = GetTextMaterialModel().CreateMaterial() as AShaderMaterial;
        material.setDiffuseTexture(this);
        material.setUniform("alpha", 1.0);
        return material;
    }

    /** Redraws every live text texture whose pixel ratio changed. Called automatically on a devicePixelRatio change. */
    static RefreshAll() {
        for (const ref of Array.from(_liveTextures)) {
            const t = ref.deref();
            if (t === undefined) {
                _liveTextures.delete(ref);
            } else {
                t._draw();
            }
        }
    }

    /** Frees the GPU texture and stops pixel-ratio refreshes. The texture can still be redrawn and used afterwards. */
    dispose() {
        this.threejs?.dispose();
        if (this._weakSelf) {
            _liveTextures.delete(this._weakSelf);
            this._weakSelf = undefined;
        }
    }

    /** Releases subscriptions and listeners (see `AObject.release`) and calls {@link dispose}. */
    release() {
        super.release();
        this.dispose();
    }

    /** Rebuilds a text texture from saved data (its text and style), and redraws it. */
    static fromJSON(data: { [name: string]: any }) {
        const tex = new ATextTexture(data._text ?? "", data._style ?? undefined, data.name);
        if (data.uid !== undefined) {
            tex.uid = data.uid;
        }
        return tex;
    }

    protected _getContext(): CanvasRenderingContext2D | null {
        if (this._ctx === undefined) {
            try {
                this._ctx = this._canvas.getContext("2d");
            } catch (e) {
                this._ctx = null;
            }
        }
        return this._ctx ?? null;
    }

    /** Draws the text if the text, style or pixel ratio changed since the last draw (or always, with `force`). */
    protected _draw(force: boolean = false) {
        const style = this._style ?? DEFAULT_TEXT_STYLE;
        const text = this._text ?? "";
        const dpr = this.dpr;
        const key = JSON.stringify([text, style, dpr]);
        if (!force && key === this._drawKey) {
            return;
        }
        this._drawKey = key;
        const ctx = this._getContext();
        if (!ctx) {
            // Nothing can be drawn, but a fixed size is still known (so geometry sized from `aspect` comes out right).
            if (style.fixedSize) {
                this._setPixelSize(Math.max(1, Math.round(style.fixedSize[0] * dpr)), Math.max(1, Math.round(style.fixedSize[1] * dpr)));
            }
            return;
        }
        const fontPx = Math.max(1, Math.round(style.fontSize * dpr));
        const font = `${style.fontWeight} ${fontPx}px ${style.fontFamily}`;
        const padX = Math.round(style.padding[0] * dpr);
        const padY = Math.round(style.padding[1] * dpr);
        let w: number;
        let h: number;
        if (style.fixedSize) {
            w = Math.max(1, Math.round(style.fixedSize[0] * dpr));
            h = Math.max(1, Math.round(style.fixedSize[1] * dpr));
        } else {
            ctx.font = font;
            w = Math.max(2, Math.ceil(ctx.measureText(text).width) + 2 * padX);
            h = Math.max(2, Math.ceil(fontPx * style.lineHeight) + 2 * padY);
        }
        const canvas = this._canvas;
        const resized = canvas.width !== w || canvas.height !== h;
        if (resized) {
            // Resizing a canvas resets its drawing state (font, fill, ...), which is set again below.
            canvas.width = w;
            canvas.height = h;
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, w, h);
        if (style.background) {
            ctx.fillStyle = style.background;
            ctx.fillRect(0, 0, w, h);
        }
        ctx.font = font;
        ctx.fillStyle = style.color;
        ctx.textAlign = style.align;
        ctx.textBaseline = style.baseline;
        const x = style.align === "left" ? padX : style.align === "center" ? w / 2 : w - padX;
        let y: number;
        switch (style.baseline) {
            case "top":
                y = padY;
                break;
            case "middle":
                y = h / 2;
                break;
            case "bottom":
                y = h - padY;
                break;
            default:
                y = padY + Math.round(fontPx * style.baselineOffset);
        }
        ctx.fillText(text, x, y);
        const tex = this.threejs;
        if (resized) {
            // A resized canvas needs a new GPU texture, not just an upload into the old one.
            tex.dispose();
        }
        tex.needsUpdate = true;
        this._setPixelSize(w, h);
    }

    /** Records the canvas size and signals {@link SIZE_CHANGED_EVENT} if it changed. */
    protected _setPixelSize(w: number, h: number) {
        const sizeChanged = this._pixelSize[0] !== w || this._pixelSize[1] !== h;
        this._pixelSize = [w, h];
        if (sizeChanged) {
            this.signalEvent(ATextTexture.SIZE_CHANGED_EVENT, this);
        }
    }
}
