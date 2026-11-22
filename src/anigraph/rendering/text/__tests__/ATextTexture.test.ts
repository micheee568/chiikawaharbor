import * as THREE from "three";
import {AMeshModel2D, AShaderMaterial, AMaterial, ATexture} from "../../../index";
import {ASerializableFromJSON, ASerializableToJSON} from "../../../base/aserial/ASerializable";
import {AssetManager} from "../../../fileio/AAssetManager";
import {ShaderManager} from "../../material/ShaderManager";
import {ATextTexture, GetTextMaterialModel, TEXT_SHADER_NAME} from "../ATextTexture";
import {DEFAULT_TEXT_STYLE, ResolveTextStyle, ATwoJSBaseline} from "../ATextStyle";
import {Color} from "../../../math";

new AMeshModel2D(); // priming reference to avoid circular-import errors (see RenderMatrix.test.ts in scene/__tests__).

/**
 * A fake 2D context: `measureText` gives each character half the font's pixel size, and every call is recorded, so the
 * layout (canvas size, anchor point, font string) can be checked without a real canvas (jsdom has none).
 */
class FakeContext2D {
    font = "";
    fillStyle = "";
    textAlign = "";
    textBaseline = "";
    calls: { name: string, args: any[], state?: any }[] = [];

    fontPx() {
        const m = /(\d+)px/.exec(this.font);
        return m ? Number(m[1]) : 10;
    }
    measureText(text: string) {
        return {width: text.length * this.fontPx() * 0.5};
    }
    setTransform(...args: any[]) { this.calls.push({name: "setTransform", args}); }
    clearRect(...args: any[]) { this.calls.push({name: "clearRect", args}); }
    fillRect(...args: any[]) { this.calls.push({name: "fillRect", args, state: {fillStyle: this.fillStyle}}); }
    fillText(...args: any[]) {
        this.calls.push({
            name: "fillText", args,
            state: {font: this.font, fillStyle: this.fillStyle, textAlign: this.textAlign, textBaseline: this.textBaseline},
        });
    }
    fills() { return this.calls.filter(c => c.name === "fillText"); }
    lastFill() { const f = this.fills(); return f[f.length - 1]; }
}

let contexts: FakeContext2D[] = [];
let getContextSpy: jest.SpyInstance | undefined;

function stubCanvas() {
    contexts = [];
    getContextSpy = jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
        const self = this as any;
        if (!self.__fakeCtx) {
            self.__fakeCtx = new FakeContext2D();
            contexts.push(self.__fakeCtx);
        }
        return self.__fakeCtx;
    } as any);
}

function ctxOf(t: ATextTexture): FakeContext2D {
    return (t.canvas as any).__fakeCtx as FakeContext2D;
}

afterEach(() => {
    getContextSpy?.mockRestore();
    getContextSpy = undefined;
});

describe("ATextStyle", () => {
    test("ResolveTextStyle fills defaults, converts colors and padding, ignores undefined", () => {
        const r = ResolveTextStyle({color: Color.FromString("#ff0000"), padding: 3, fontSize: undefined, background: "#123456"});
        expect(r.color).toBe("#ff0000");
        expect(r.padding).toEqual([3, 3]);
        expect(r.fontSize).toBe(DEFAULT_TEXT_STYLE.fontSize);
        expect(r.background).toBe("#123456");
        const r2 = ResolveTextStyle({background: null, padding: [4, 1]}, r);
        expect(r2.background).toBeNull();
        expect(r2.padding).toEqual([4, 1]);
        expect(r2.color).toBe("#ff0000");
        // The result is plain JSON (safe in valtio state and saved data).
        expect(JSON.parse(JSON.stringify(r2))).toEqual(r2);
    });

    test("ATwoJSBaseline maps alphabetic to Two.js's name", () => {
        expect(ATwoJSBaseline("alphabetic")).toBe("baseline");
        expect(ATwoJSBaseline("middle")).toBe("middle");
    });
});

describe("ATextTexture without a 2D context (plain jsdom)", () => {
    test("constructs, keeps text and style, reports 1×1 and aspect 1, and never throws", () => {
        const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        try {
            const t = new ATextTexture("hello", {fontSize: 20});
            expect(t).toBeInstanceOf(ATexture);
            expect(t.text).toBe("hello");
            expect(t.style.fontSize).toBe(20);
            expect(t.aspect).toBe(1);
            expect(t.pixelWidth).toBe(1);
            t.setText("world");
            t.setStyle({color: "#fff"});
            t.redraw();
            expect(t.text).toBe("world");
            // A fixed size is known even without a context.
            const fixed = new ATextTexture("f", {fixedSize: [300, 30]});
            fixed.setDPR(1);
            expect(fixed.aspect).toBeCloseTo(10);
        } finally {
            errSpy.mockRestore();
        }
    });

    test("texture settings: CanvasTexture, clamp wrap, linear filtering, no mipmaps, premultiplied alpha", () => {
        const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        try {
            const t = new ATextTexture("x");
            expect(t.threejs).toBeInstanceOf(THREE.CanvasTexture);
            expect(t.threejs.wrapS).toBe(THREE.ClampToEdgeWrapping);
            expect(t.threejs.wrapT).toBe(THREE.ClampToEdgeWrapping);
            expect(t.threejs.minFilter).toBe(THREE.LinearFilter);
            expect(t.threejs.generateMipmaps).toBe(false);
            expect(t.threejs.premultiplyAlpha).toBe(true);
            t.setMipmaps(true);
            expect(t.threejs.generateMipmaps).toBe(true);
            expect(t.threejs.minFilter).toBe(THREE.LinearMipmapLinearFilter);
        } finally {
            errSpy.mockRestore();
        }
    });
});

describe("ATextTexture with a stubbed 2D context", () => {
    beforeEach(() => stubCanvas());

    test("fits the canvas to the text: width = measured + 2·padX, height = ceil(fontPx·lineHeight) + 2·padY", () => {
        const t = new ATextTexture("abcd", {fontSize: 20, padding: [2, 1]});
        t.setDPR(1);
        // measureText: 4 chars × 10 px = 40.
        expect(t.pixelWidth).toBe(40 + 4);
        expect(t.pixelHeight).toBe(Math.ceil(20 * 1.35) + 2);
        expect(t.aspect).toBeCloseTo(44 / 29);
        expect(t.canvas.width).toBe(44);
        const fill = ctxOf(t).lastFill();
        expect(fill.args[0]).toBe("abcd");
        // left / alphabetic: x = padX, y = padY + round(fontPx·baselineOffset)
        expect(fill.args[1]).toBe(2);
        expect(fill.args[2]).toBe(1 + Math.round(20 * 1.05));
        expect(fill.state.font).toBe(`400 20px ${DEFAULT_TEXT_STYLE.fontFamily}`);
    });

    test("draws at the pixel ratio; CSS size stays the same", () => {
        const t = new ATextTexture("abcd", {fontSize: 20, padding: [2, 0]});
        t.setDPR(1);
        const cssW = t.cssWidth, cssH = t.cssHeight;
        t.setDPR(2);
        expect(ctxOf(t).lastFill().state.font).toContain("40px");
        expect(t.pixelWidth).toBe(80 + 8);
        expect(t.cssWidth).toBeCloseTo(cssW);
        expect(t.cssHeight).toBeCloseTo(Math.ceil(40 * 1.35) / 2);
        expect(Math.abs(t.cssHeight - cssH)).toBeLessThanOrEqual(0.5);
    });

    test("redraws only when something changed", () => {
        const t = new ATextTexture("same", {fontSize: 12});
        t.setDPR(1);
        const n = ctxOf(t).fills().length;
        t.setText("same");
        t.setStyle({fontSize: 12});
        t.setDPR(1);
        expect(ctxOf(t).fills().length).toBe(n);
        t.setText("diff");
        expect(ctxOf(t).fills().length).toBe(n + 1);
        t.redraw();
        expect(ctxOf(t).fills().length).toBe(n + 2);
    });

    test("onSizeChange fires when the canvas size changes, not for content-only changes; resize disposes the GPU texture", () => {
        const t = new ATextTexture("ab", {fontSize: 10});
        t.setDPR(1);
        const seen: number[] = [];
        const sw = t.onSizeChange(tex => seen.push(tex.pixelWidth));
        const disposeSpy = jest.fn();
        t.threejs.addEventListener("dispose", disposeSpy);
        const v0 = t.threejs.version;
        t.setText("cd"); // same length: same size
        expect(seen).toEqual([]);
        expect(disposeSpy).not.toHaveBeenCalled();
        expect(t.threejs.version).toBeGreaterThan(v0); // content uploaded again
        t.setText("abcdef");
        expect(seen).toEqual([t.pixelWidth]);
        expect(disposeSpy).toHaveBeenCalledTimes(1);
        sw.deactivate();
        t.setText("a");
        expect(seen.length).toBe(1);
    });

    test("fixedSize keeps the canvas (and aspect) constant and anchors by align/baseline", () => {
        const t = new ATextTexture("short", {fixedSize: [200, 20], align: "center", baseline: "middle", fontSize: 12});
        t.setDPR(1);
        expect([t.pixelWidth, t.pixelHeight]).toEqual([200, 20]);
        const seen = jest.fn();
        t.onSizeChange(seen);
        t.setText("a much much longer piece of text");
        expect([t.pixelWidth, t.pixelHeight]).toEqual([200, 20]);
        expect(seen).not.toHaveBeenCalled();
        const fill = ctxOf(t).lastFill();
        expect(fill.args[1]).toBe(100);
        expect(fill.args[2]).toBe(10);
        expect(fill.state.textAlign).toBe("center");
        expect(fill.state.textBaseline).toBe("middle");
        t.setStyle({align: "right", baseline: "top", padding: [3, 2]});
        const f2 = ctxOf(t).lastFill();
        expect(f2.args[1]).toBe(197);
        expect(f2.args[2]).toBe(2);
    });

    test("background fills the whole canvas before the text", () => {
        const t = new ATextTexture("bg", {background: "#202020"});
        t.setDPR(1);
        const ctx = ctxOf(t);
        const rect = ctx.calls.filter(c => c.name === "fillRect").pop()!;
        expect(rect.args).toEqual([0, 0, t.pixelWidth, t.pixelHeight]);
        expect(rect.state.fillStyle).toBe("#202020");
    });

    test("toJSON/fromJSON round-trips the text and style and redraws", () => {
        const t = new ATextTexture("saved", {fontSize: 30, color: "#00ff00", fixedSize: [100, 40]}, "myLabel");
        const revived = ASerializableFromJSON<ATextTexture>(ASerializableToJSON(t));
        expect(revived).toBeInstanceOf(ATextTexture);
        expect(revived).not.toBe(t);
        expect(revived.text).toBe("saved");
        expect(revived.style).toEqual(t.style);
        expect(revived.name).toBe("myLabel");
        expect(revived.threejs).toBeInstanceOf(THREE.CanvasTexture);
        expect(ctxOf(revived).lastFill().args[0]).toBe("saved");
    });
});

describe("ATextTexture.createMaterial", () => {
    test("uses the registered text model: premultiplied, transparent, no depth write, unlit; texture bound as diffuse", () => {
        const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        try {
            const t = new ATextTexture("m");
            const material = t.createMaterial();
            expect(material).toBeInstanceOf(AShaderMaterial);
            expect(AssetManager.materials.getMaterialModel(TEXT_SHADER_NAME)).toBe(GetTextMaterialModel());
            const three = material.threejs;
            expect(three.premultipliedAlpha).toBe(true);
            expect(three.transparent).toBe(true);
            expect(three.depthWrite).toBe(false);
            expect(three.lights).toBe(false);
            expect(three.blending).toBe(THREE.NormalBlending);
            expect(three.uniforms["diffuseMap"].value).toBe(t.threejs);
            expect(material.getUniformValue("alpha")).toBe(1);
            expect(three.fragmentShader).toContain("* alpha");
            // The model's settings come back with a material restored from saved data.
            const revived = AMaterial.fromJSON({modelName: TEXT_SHADER_NAME}) as AShaderMaterial;
            expect(revived.threejs.premultipliedAlpha).toBe(true);
            expect(revived.threejs.depthWrite).toBe(false);
        } finally {
            errSpy.mockRestore();
        }
    });

    test("ShaderManager.RegisterShaderSource registers inline source without fetching", async () => {
        const src = ShaderManager.RegisterShaderSource("InlineTestShader", "void main(){}", "void main(){ }");
        // The registry keeps sources in reactive (valtio) state, so it hands back a proxy of `src`, not `src` itself.
        expect(ShaderManager.GetShaderSource("InlineTestShader").vertexSource).toBe("void main(){}");
        expect(ShaderManager.GetShaderSource("InlineTestShader").fragSource).toBe("void main(){ }");
        expect(src.vertexSource).toBe("void main(){}");
        await expect(ShaderManager.getShaderPromise("InlineTestShader")).resolves.toBe(src);
    });
});
