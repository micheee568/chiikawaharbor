/**
 * The devicePixelRatio watch in ATextTexture: a `(resolution: Ndppx)` media query whose `change` calls
 * `ATextTexture.RefreshAll()` and re-arms the query for the new ratio. In its own file because the watch is installed
 * once per module (a module-level flag).
 */
import {AMeshModel2D} from "../../../index";
import {ATextTexture} from "../ATextTexture";

new AMeshModel2D(); // priming reference to avoid circular-import errors (see RenderMatrix.test.ts in scene/__tests__).

describe("ATextTexture devicePixelRatio watch", () => {
    const queries: string[] = [];
    const listeners: (() => void)[] = [];
    let originalMatchMedia: any;
    let getContextSpy: jest.SpyInstance;

    beforeAll(() => {
        originalMatchMedia = (window as any).matchMedia;
        (window as any).matchMedia = (query: string) => {
            queries.push(query);
            return {
                media: query,
                addEventListener: (_: string, cb: () => void) => listeners.push(cb),
                removeEventListener: () => {},
            };
        };
        Object.defineProperty(window, "devicePixelRatio", {configurable: true, value: 1});
    });

    // In beforeEach: CRA's Jest config resets mocks before every test.
    beforeEach(() => {
        getContextSpy = jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function () {
            return {
                font: "",
                measureText(text: string) {
                    const m = /(\d+)px/.exec(this.font);
                    return {width: text.length * (m ? Number(m[1]) : 10) * 0.5};
                },
                setTransform() {}, clearRect() {}, fillRect() {}, fillText() {},
            } as any;
        } as any);
    });

    afterEach(() => getContextSpy.mockRestore());

    afterAll(() => {
        (window as any).matchMedia = originalMatchMedia;
        Object.defineProperty(window, "devicePixelRatio", {configurable: true, value: 1});
    });

    test("a pixel-ratio change redraws live textures at the new ratio and re-arms the query", () => {
        const t = new ATextTexture("abcd", {fontSize: 20, padding: [2, 0]});
        expect(queries).toEqual(["(resolution: 1dppx)"]);
        const w1 = t.pixelWidth;
        const cssW = t.cssWidth;
        expect(w1).toBe(44);

        Object.defineProperty(window, "devicePixelRatio", {configurable: true, value: 2});
        listeners[listeners.length - 1]();

        expect(t.pixelWidth).toBe(88);
        expect(t.cssWidth).toBeCloseTo(cssW);
        expect(queries[queries.length - 1]).toBe("(resolution: 2dppx)");

        // A disposed texture is no longer refreshed.
        t.dispose();
        Object.defineProperty(window, "devicePixelRatio", {configurable: true, value: 1});
        listeners[listeners.length - 1]();
        expect(t.pixelWidth).toBe(88);
    });
});
