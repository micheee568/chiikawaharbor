import {ATwoJSGraphicObject} from "../ATwoJSGraphicObject";
import {ATwoJSDisplayObject} from "../ATwoJSDisplayObject";
import {Color, Vec2} from "../../../math";
import {Two, TwoGroup, TwoText} from "../TwoJSImport";
import type {ATextAlign, ATextBaseline, ATextFontStyle} from "../../text/ATextStyle";
import {ATwoJSBaseline, TextColorToCSS} from "../../text/ATextStyle";

/**
 * A single line of text rendered via Two.js.
 *
 * The text is anchored at the local origin (0, 0) of its group; position is
 * controlled by `setPosition` or by the owning {@link ATwoJSNodeView}'s transform.
 *
 * Default style: opaque black fill, no stroke ({@link ATwoJSMaterial} gives shapes
 * a stroke by default, which looks like a bold outline on text). The stroke is
 * turned off in the material itself, so it stays off when other style setters
 * (such as `setColor`) re-apply the material. Call `setStroke` to give the text
 * an outline on purpose.
 *
 * Font settings (`setFontFamily`, `setFontWeight`, `setFontSize`, `setBaseline`, or all at once with `setStyle`) use the
 * same {@link ATextFontStyle} type as the Three.js {@link ATextTexture}. Code that builds raw Two.js shapes each time it
 * draws (rather than keeping a graphic object) can use {@link ATwoJSTextGraphic.MakeTwoText} for the same styling.
 */
export class ATwoJSTextGraphic extends ATwoJSGraphicObject {
    protected _text: any;

    /**
     * @param message Text content.
     * @param size    Font size in pixels (default 12).
     * @param color   Fill color (default: opaque black).
     */
    constructor(message: string = "", size: number = 12, color?: Color) {
        super(color ?? Color.Black());
        this._text = new Two.Text(message, 0, 0, {size});
        const group: TwoGroup = new Two.Group();
        group.add(this._text);
        this._displayObject = new ATwoJSDisplayObject(group);
        // Turn the stroke off in the material (not just on the shape), so later
        // calls that re-apply the material keep it off.
        this._material.setStrokeEnabled(false);
        this._material.applyToShape(this._text);
    }

    /** The Two.js `Text` shape. */
    get twoShape(): TwoText {
        return this._text;
    }

    /** Replaces the displayed text without recreating the shape. */
    setText(message: string): void {
        this._text.value = message;
    }

    /** Moves the text by setting its group's translation (relative to the owning view). */
    setPosition(position: Vec2): void {
        this.displayObject.nativeGroup.translation.set(position.x, position.y);
    }

    /**
     * Counter-flips the text vertically (`flipped = true`) or restores it. A window whose camera uses
     * `TwoJSConvention.WORLD_Y_UP` flips its whole drawing in y, which would mirror text; flipping the text shape
     * itself (not its group, so `setPosition` is unaffected) cancels that out. Node views call this automatically.
     */
    setYFlipped(flipped: boolean): void {
        this._text.scale = flipped ? new Two.Vector(1, -1) : 1;
    }

    /** Whether the text is currently counter-flipped (see `setYFlipped`). */
    get yFlipped(): boolean {
        const s = this._text.scale;
        return typeof s !== "number" && s.y < 0;
    }

    /** Sets the horizontal alignment ("left" | "center" | "right"). */
    setAlignment(alignment: ATextAlign): void {
        this._text.alignment = alignment;
    }

    /** Sets the CSS font-family list (Two.js default: `"sans-serif"`). */
    setFontFamily(family: string): void {
        this._text.family = family;
    }

    /** Sets the font weight (a number like `600`, or a keyword like `"bold"`). */
    setFontWeight(weight: string | number): void {
        this._text.weight = weight;
    }

    /** Sets the font size, in the view's units (pixels for an unscaled view). */
    setFontSize(size: number): void {
        this._text.size = size;
    }

    /**
     * Sets the vertical anchor: `"top"`, `"middle"`, `"bottom"` or `"alphabetic"` (the baseline the letters sit on;
     * Two.js's `"baseline"`). Two.js's default is `"middle"`.
     */
    setBaseline(baseline: ATextBaseline): void {
        this._text.baseline = ATwoJSBaseline(baseline);
    }

    /**
     * Applies the fields of `style` that are set (unset fields are left as they are). `color` goes through
     * {@link setColor} (the material), so it survives later style changes.
     */
    setStyle(style: ATextFontStyle): void {
        if (style.fontFamily !== undefined) this.setFontFamily(style.fontFamily);
        if (style.fontWeight !== undefined) this.setFontWeight(style.fontWeight);
        if (style.fontSize !== undefined) this.setFontSize(style.fontSize);
        if (style.align !== undefined) this.setAlignment(style.align);
        if (style.baseline !== undefined) this.setBaseline(style.baseline);
        if (style.color !== undefined) {
            this.setColor(typeof style.color === "string" ? Color.FromString(style.color) : style.color);
        }
    }

    /**
     * Makes a raw, styled `Two.Text` at `(x, y)`: filled (no stroke), with the fields of `style` that are set (Two.js
     * defaults for the rest). For code that rebuilds its Two.js shapes each time it draws; to keep a text object
     * around, use an `ATwoJSTextGraphic` instead.
     */
    static MakeTwoText(message: string, x: number, y: number, style: ATextFontStyle = {}): TwoText {
        const options: { [name: string]: any } = {};
        if (style.fontSize !== undefined) options.size = style.fontSize;
        if (style.fontFamily !== undefined) options.family = style.fontFamily;
        if (style.fontWeight !== undefined) options.weight = style.fontWeight;
        if (style.align !== undefined) options.alignment = style.align;
        if (style.baseline !== undefined) options.baseline = ATwoJSBaseline(style.baseline);
        const text = new Two.Text(message, x, y, options);
        if (style.color !== undefined) {
            text.fill = TextColorToCSS(style.color);
        }
        text.noStroke();
        return text;
    }
}
