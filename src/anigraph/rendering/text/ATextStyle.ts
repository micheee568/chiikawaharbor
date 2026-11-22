import {Color} from "../../math";

/** Horizontal text alignment (where the anchor sits on the line: its left edge, center or right edge). */
export type ATextAlign = "left" | "center" | "right";

/**
 * Vertical text anchor. `"alphabetic"` is the baseline the letters sit on; `"top"`, `"middle"` and `"bottom"` refer to
 * the line box. (Two.js calls the alphabetic baseline `"baseline"`; {@link ATwoJSBaseline} converts.)
 */
export type ATextBaseline = "top" | "middle" | "bottom" | "alphabetic";

/**
 * Font settings shared by the Three.js text texture ({@link ATextTexture}) and Two.js text
 * (`ATwoJSTextGraphic.setStyle` / `ATwoJSTextGraphic.MakeTwoText`). Every field is optional; what an unset field means
 * depends on the user (see each class).
 */
export interface ATextFontStyle {
    /** CSS font-family list, e.g. `'"Helvetica Neue", Arial, sans-serif'`. */
    fontFamily?: string;
    /** CSS font weight: a number (`400`, `600`) or a keyword (`"bold"`). */
    fontWeight?: string | number;
    /** Font size in CSS pixels (Two.js: in the view's units). */
    fontSize?: number;
    /** Fill color: an AniGraph {@link Color} or any CSS color string. Colors are sRGB. */
    color?: Color | string;
    /** Horizontal alignment. */
    align?: ATextAlign;
    /** Vertical anchor. */
    baseline?: ATextBaseline;
}

/**
 * Style for an {@link ATextTexture}: the font settings plus how the text is laid out on its canvas. Sizes are in CSS
 * pixels; the canvas is drawn at `size × devicePixelRatio`.
 */
export interface ATextStyle extends ATextFontStyle { // styles a class reuses are kept in a static TextStyles = {...} object
    /** Fill behind the text (a box), or `null`/unset for a transparent background. */
    background?: Color | string | null;
    /** Space around the text in CSS px: one number for all sides, or `[x, y]`. */
    padding?: number | [number, number];
    /**
     * Height of the text's line box, as a multiple of `fontSize` (default 1.35). With no `fixedSize`, the canvas is
     * this tall plus vertical padding.
     */
    lineHeight?: number;
    /**
     * Where the alphabetic baseline sits, as a multiple of `fontSize` below the top of the line box (default 1.05). Used
     * only when `baseline` is `"alphabetic"`.
     */
    baselineOffset?: number;
    /**
     * A fixed canvas size `[width, height]` in CSS px, or `null`/unset to fit the canvas to the text. With a fixed size
     * the aspect ratio never changes (so geometry never has to), and text that doesn't fit is clipped.
     */
    fixedSize?: [number, number] | null;
}

/**
 * {@link ATextStyle} with every field filled in and colors converted to CSS strings: the plain-JSON form that
 * {@link ATextTexture} stores in its state and saves.
 */
export interface ATextStyleResolved {
    fontFamily: string;
    fontWeight: string | number;
    fontSize: number;
    color: string;
    align: ATextAlign;
    baseline: ATextBaseline;
    background: string | null;
    padding: [number, number];
    lineHeight: number;
    baselineOffset: number;
    fixedSize: [number, number] | null;
}

/** The default font stack (system UI sans-serif). */
export const DEFAULT_TEXT_FONT_FAMILY = 'system-ui, -apple-system, "Helvetica Neue", "Segoe UI", Arial, sans-serif';

/** Defaults for every {@link ATextStyle} field. */
export const DEFAULT_TEXT_STYLE: ATextStyleResolved = {
    fontFamily: DEFAULT_TEXT_FONT_FAMILY,
    fontWeight: 400,
    fontSize: 16,
    color: "#000000",
    align: "left",
    baseline: "alphabetic",
    background: null,
    padding: [2, 0],
    lineHeight: 1.35,
    baselineOffset: 1.05,
    fixedSize: null,
};

/** Converts an AniGraph {@link Color} or CSS string to a CSS color string (`Color`s keep their alpha). */
export function TextColorToCSS(color: Color | string): string {
    if (typeof color === "string") {
        return color;
    }
    return color.a < 1 ? color.toRGBAString() : color.toHexString();
}

/**
 * Merges `style` over `base` and returns a plain-JSON {@link ATextStyleResolved} (colors as CSS strings, padding as
 * `[x, y]`). Fields set to `undefined` in `style` are ignored.
 */
export function ResolveTextStyle(style: Partial<ATextStyle> | undefined, base: ATextStyleResolved = DEFAULT_TEXT_STYLE): ATextStyleResolved {
    const r: ATextStyleResolved = {
        ...base,
        padding: [base.padding[0], base.padding[1]],
        fixedSize: base.fixedSize ? [base.fixedSize[0], base.fixedSize[1]] : null,
    };
    if (!style) {
        return r;
    }
    if (style.fontFamily !== undefined) r.fontFamily = style.fontFamily;
    if (style.fontWeight !== undefined) r.fontWeight = style.fontWeight;
    if (style.fontSize !== undefined) r.fontSize = style.fontSize;
    if (style.color !== undefined) r.color = TextColorToCSS(style.color);
    if (style.align !== undefined) r.align = style.align;
    if (style.baseline !== undefined) r.baseline = style.baseline;
    if (style.background !== undefined) r.background = style.background === null ? null : TextColorToCSS(style.background);
    if (style.padding !== undefined) {
        r.padding = Array.isArray(style.padding) ? [style.padding[0], style.padding[1]] : [style.padding, style.padding];
    }
    if (style.lineHeight !== undefined) r.lineHeight = style.lineHeight;
    if (style.baselineOffset !== undefined) r.baselineOffset = style.baselineOffset;
    if (style.fixedSize !== undefined) r.fixedSize = style.fixedSize ? [style.fixedSize[0], style.fixedSize[1]] : null;
    return r;
}

/** Converts an {@link ATextBaseline} to Two.js's name for it (Two.js calls the alphabetic baseline `"baseline"`). */
export function ATwoJSBaseline(baseline: ATextBaseline): string {
    return baseline === "alphabetic" ? "baseline" : baseline;
}
