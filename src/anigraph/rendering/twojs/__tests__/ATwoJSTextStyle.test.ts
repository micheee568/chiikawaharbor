/**
 * Font settings on `ATwoJSTextGraphic` (`setFontFamily`, `setFontWeight`, `setFontSize`, `setBaseline`, `setStyle`) and
 * the raw-shape factory `ATwoJSTextGraphic.MakeTwoText`, which replaced hand-built `Two.Text` calls in
 * scenes. The factory must give the same shape the hand-built code did, so existing drawings and Save SVG output are
 * unchanged.
 */
import {AMeshModel2D} from "../../../scene/nodes/2d/mesh2d/AMeshModel2D";
import {Color} from "../../../math";
import {ATwoJSTextGraphic} from "../graphicelements";
import {Two} from "../TwoJSImport";

new AMeshModel2D(); // priming reference to avoid circular-import errors (see RenderMatrix.test.ts in scene/__tests__).

/** The properties of a Two.js text shape that matter for how it draws and exports. */
function props(t: any) {
    return {
        value: t.value, x: t.translation.x, y: t.translation.y, size: t.size, family: t.family, weight: t.weight,
        alignment: t.alignment, baseline: t.baseline, fill: t.fill, stroke: t.stroke,
    };
}

describe("ATwoJSTextGraphic.MakeTwoText", () => {
    test("matches the hand-built Two.Text scenes used before", () => {
        const family = '"Inter", "Helvetica Neue", Arial, sans-serif';
        const old = new Two.Text("p₁", 10, 20, {size: 14, family, weight: 600, alignment: "left", baseline: "middle"});
        old.fill = "#334455";
        old.noStroke();
        const made = ATwoJSTextGraphic.MakeTwoText("p₁", 10, 20, {
            fontSize: 14, fontFamily: family, fontWeight: 600, align: "left", baseline: "middle", color: "#334455",
        });
        expect(props(made)).toEqual(props(old));
    });

    test("unset fields keep Two.js's defaults; alphabetic maps to Two.js's 'baseline'; Color fills become CSS", () => {
        const plain = new Two.Text("x", 0, 0);
        plain.noStroke();
        expect(props(ATwoJSTextGraphic.MakeTwoText("x", 0, 0))).toEqual(props(plain));
        const t = ATwoJSTextGraphic.MakeTwoText("x", 0, 0, {baseline: "alphabetic", color: Color.FromString("#ff0000")});
        expect(t.baseline).toBe("baseline");
        expect(t.fill).toBe("#ff0000");
    });
});

describe("ATwoJSTextGraphic font setters", () => {
    test("the constructor's defaults are unchanged", () => {
        const t = new ATwoJSTextGraphic("hello", 12);
        const plain = new Two.Text("hello", 0, 0, {size: 12});
        expect(t.twoShape.family).toBe(plain.family);
        expect(t.twoShape.weight).toBe(plain.weight);
        expect(t.twoShape.baseline).toBe(plain.baseline);
        expect(t.twoShape.alignment).toBe(plain.alignment);
    });

    test("setters and setStyle change only what they are given; color goes through the material", () => {
        const t = new ATwoJSTextGraphic("hello", 12);
        t.setFontFamily("serif");
        t.setFontWeight(700);
        t.setFontSize(20);
        t.setBaseline("alphabetic");
        expect([t.twoShape.family, t.twoShape.weight, t.twoShape.size, t.twoShape.baseline]).toEqual(["serif", 700, 20, "baseline"]);
        t.setStyle({align: "right", color: "#0000ff"});
        expect(t.twoShape.alignment).toBe("right");
        expect(t.twoShape.family).toBe("serif");
        expect(t.twoShape.size).toBe(20);
        expect(t.twoShape.fill).toBe("rgb(0,0,255)");
        expect(t.twoShape.stroke).toBe("none");
        // The color is in the material, so re-applying the material (as other style setters do) keeps it.
        t.setDashes([2, 2]);
        expect(t.twoShape.fill).toBe("rgb(0,0,255)");
    });
});
