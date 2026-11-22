import * as fs from "fs";
import * as path from "path";
import {EXAMPLE_GALLERY_SCENES, EXAMPLE_GALLERY_SECTIONS} from "../ExampleGalleryScenes";
import {groupScenesBySection} from "../GallerySections";

/**
 * Checks the example gallery's registry (`ExampleGalleryScenes.ts`). Only the registry is imported; no scene's `load`
 * is called, so no scene code or app state is created.
 */
describe("EXAMPLE_GALLERY_SCENES", () => {
    const scenesRoot = path.join(__dirname, "..", "..", "Scenes");

    test("ids are unique and URL-safe", () => {
        const ids = EXAMPLE_GALLERY_SCENES.map((entry) => entry.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) {
            expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        }
    });

    test("every dir is a scene folder under src/Scenes with an index file", () => {
        for (const entry of EXAMPLE_GALLERY_SCENES) {
            const folder = path.join(scenesRoot, entry.dir);
            const hasIndex = ["index.ts", "index.tsx"].some((f) => fs.existsSync(path.join(folder, f)));
            expect({dir: entry.dir, hasIndex}).toEqual({dir: entry.dir, hasIndex: true});
        }
    });

    test("every entry names a listed section, so none falls into a folder-named section", () => {
        for (const entry of EXAMPLE_GALLERY_SCENES) {
            expect({id: entry.id, listed: entry.section !== undefined && entry.section in EXAMPLE_GALLERY_SECTIONS})
                .toEqual({id: entry.id, listed: true});
        }
        const keys = groupScenesBySection(EXAMPLE_GALLERY_SCENES, 1, EXAMPLE_GALLERY_SECTIONS).map((s) => s.key);
        expect(keys.every((k) => k in EXAMPLE_GALLERY_SECTIONS)).toBe(true);
    });

    test("every example scene folder is in the gallery", () => {
        const examplesRoot = path.join(scenesRoot, "FinalProjectExampleScenes");
        // Shared code and tests, not scenes.
        const notScenes = new Set(["common", "__tests__"]);
        const sceneFolders = fs.readdirSync(examplesRoot, {withFileTypes: true})
            .filter((e) => e.isDirectory() && !notScenes.has(e.name))
            .map((e) => `FinalProjectExampleScenes/${e.name}`);
        const registered = new Set(EXAMPLE_GALLERY_SCENES.map((entry) => entry.dir));
        expect(sceneFolders.filter((dir) => !registered.has(dir))).toEqual([]);
    });
});
