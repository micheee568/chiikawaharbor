import type {GallerySceneEntry, GallerySectionInfo} from "./GalleryTypes";

/**
 * A section and its scenes, ready to render.
 */
export interface GallerySection {
    /** The section key: the scenes' `section` field, or their folder path's first `depth` segments. */
    key: string;
    info: GallerySectionInfo;
    scenes: GallerySceneEntry[];
}

/**
 * The section key of a scene folder: its first `depth` path segments. For example
 * `sectionKeyForDir("Examples/Lighting/Basic")` is "Examples", and with `depth = 2` it's
 * "Examples/Lighting".
 */
export function sectionKeyForDir(dir: string, depth: number = 1): string {
    const segments = dir.split("/").filter((s) => s.length > 0);
    return segments.slice(0, Math.max(1, depth)).join("/");
}

/** The section key of one scene: its `section` field if set, else its folder's first `depth` segments. */
export function sectionKeyForScene(scene: GallerySceneEntry, depth: number = 1): string {
    return scene.section ?? sectionKeyForDir(scene.dir, depth);
}

/**
 * Groups scenes into sections: by their `section` field when set, otherwise by the first `depth` segments of their
 * `dir`.
 *
 * - Sections listed in `sectionInfo` come first, in its key order. Other folders follow alphabetically, titled with
 *   the folder path.
 * - Scenes keep their input order within a section.
 * - Empty sections are left out.
 *
 * @param scenes - the scenes to group.
 * @param depth - how many folder levels make a section (1 = top folder under `src/Scenes`).
 * @param sectionInfo - section titles and order.
 */
export function groupScenesBySection(
    scenes: GallerySceneEntry[],
    depth: number = 1,
    sectionInfo: Record<string, GallerySectionInfo> = {}
): GallerySection[] {
    // Bucket scenes by key, preserving their order.
    const buckets = new Map<string, GallerySceneEntry[]>();
    for (const scene of scenes) {
        const key = sectionKeyForScene(scene, depth);
        if (!buckets.has(key)) {
            buckets.set(key, []);
        }
        buckets.get(key)!.push(scene);
    }

    // Listed sections in their declared order, then the rest alphabetically.
    const listedKeys = Object.keys(sectionInfo).filter((key) => buckets.has(key));
    const otherKeys = Array.from(buckets.keys())
        .filter((key) => !(key in sectionInfo))
        .sort((a, b) => a.localeCompare(b));

    return [...listedKeys, ...otherKeys].map((key) => ({
        key,
        info: sectionInfo[key] ?? {title: key},
        scenes: buckets.get(key)!,
    }));
}
