import {groupScenesBySection, sectionKeyForDir} from "../GallerySections";
import type {GallerySceneEntry} from "../GalleryTypes";

/** A registry entry for tests; `load` is never called. */
function scene(id: string, dir: string): GallerySceneEntry {
    return {id, title: id, description: "", dir, load: () => Promise.reject(new Error("not loaded in tests"))};
}

/**
 * Tests for grouping gallery scenes into sections by folder (`GallerySections.ts`).
 */
describe("groupScenesBySection", () => {
    const info = {
        Examples: {title: "Example Scenes"},
        Basics: {title: "Basics"},
        Extras: {title: "Extras"},
    };

    test("sections follow the listed order, then unlisted folders alphabetically", () => {
        const sections = groupScenesBySection([
            scene("z", "Zeta/Z"),
            scene("c1", "Basics/Starter"),
            scene("a", "Alpha/A"),
            scene("g1", "Examples/Particles"),
        ], 1, info);
        expect(sections.map((s) => s.key)).toEqual(["Examples", "Basics", "Alpha", "Zeta"]);
    });

    test("a nested scene folder goes to its top folder", () => {
        const sections = groupScenesBySection([scene("e", "Examples/Lighting/Basic")], 1, info);
        expect(sections).toHaveLength(1);
        expect(sections[0].key).toBe("Examples");
    });

    test("an unlisted folder is titled with its folder name", () => {
        const sections = groupScenesBySection([scene("x", "Unlisted/Scene")], 1, info);
        expect(sections[0].info.title).toBe("Unlisted");
    });

    test("empty sections are left out, and scenes keep their order", () => {
        const sections = groupScenesBySection([
            scene("b", "Examples/B"),
            scene("a", "Examples/A"),
        ], 1, info);
        expect(sections.map((s) => s.key)).toEqual(["Examples"]);
        expect(sections[0].scenes.map((s) => s.id)).toEqual(["b", "a"]);
    });

    test("depth 2 gives nested sections", () => {
        const sections = groupScenesBySection([
            scene("gl", "Examples/Lighting/Basic"),
            scene("mixed", "Examples/Lighting/Advanced"),
            scene("tone", "Examples/Particles"),
        ], 2, info);
        expect(sections.map((s) => s.key)).toEqual(["Examples/Lighting", "Examples/Particles"]);
        expect(sections[0].scenes).toHaveLength(2);
    });

    test("a scene's section field overrides its folder, in the listed order", () => {
        const withSection = (id: string, dir: string, section: string) => ({...scene(id, dir), section});
        const sections = groupScenesBySection([
            withSection("p", "Shared/Particles", "rendering"),
            withSection("s", "Shared/Starter", "start"),
            scene("x", "Shared/Other"),
        ], 1, {start: {title: "Getting Started"}, rendering: {title: "Rendering"}});
        expect(sections.map((s) => s.key)).toEqual(["start", "rendering", "Shared"]);
        expect(sections[0].info.title).toBe("Getting Started");
    });

    test("sectionKeyForDir takes the first segments", () => {
        expect(sectionKeyForDir("Examples/Lighting/Basic")).toBe("Examples");
        expect(sectionKeyForDir("Examples/Lighting/Basic", 2)).toBe("Examples/Lighting");
    });
});
