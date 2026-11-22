/**
 * Tests for `RemoveEmptySVGGroups`, which `ATwoJSSceneController.saveToSVG` runs on its copy of the scene so exported
 * SVG files don't contain empty `<g>` elements (e.g. the group a Two.js scene view creates for the camera).
 */
// Import order matters: see the note in RenderMatrix.test.ts.
import {AMeshModel2D} from "../nodes/2d/mesh2d/AMeshModel2D";
import {RemoveEmptySVGGroups} from "../ATwoJSSceneController";

new AMeshModel2D(); // priming reference only.

const NS = "http://www.w3.org/2000/svg";
function el(tag: string, ...children: Element[]): Element {
    const e = document.createElementNS(NS, tag);
    children.forEach((c) => e.appendChild(c));
    return e;
}
function serialize(e: Element): string {
    return new XMLSerializer().serializeToString(e).replace(/ xmlns="[^"]*"/g, "");
}

describe("RemoveEmptySVGGroups", () => {
    test("removes an empty camera group and keeps groups with content", () => {
        const root = el("g", el("g") /* camera */, el("g", el("path")), el("rect"));
        RemoveEmptySVGGroups(root);
        expect(serialize(root)).toBe("<g><g><path/></g><rect/></g>");
    });

    test("removes groups that only contain empty groups (bottom-up)", () => {
        const root = el("g", el("g", el("g", el("g"))), el("circle"));
        RemoveEmptySVGGroups(root);
        expect(serialize(root)).toBe("<g><circle/></g>");
    });

    test("keeps the root even when it ends up empty", () => {
        const root = el("g", el("g"));
        RemoveEmptySVGGroups(root);
        expect(serialize(root)).toBe("<g/>");
    });

    test("keeps empty non-group elements (e.g. a path with no children)", () => {
        const root = el("g", el("path"), el("text"));
        RemoveEmptySVGGroups(root);
        expect(serialize(root)).toBe("<g><path/><text/></g>");
    });
});
