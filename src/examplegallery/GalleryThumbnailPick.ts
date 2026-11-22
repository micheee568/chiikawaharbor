/**
 * Pure helpers for choosing a scene's gallery thumbnail from the files webpack found (see `GalleryThumbnails.ts`).
 * Kept separate from `GalleryThumbnails.ts` so tests can import them without webpack's `require.context`.
 */

/**
 * Thumbnail extensions in order of preference, for a folder that has more than one. Reorder to change the preference.
 */
export const THUMBNAIL_EXTENSION_PREFERENCE = ["mp4", "gif", "png", "jpg", "jpeg"];

/** Extensions drawn as a `<video>` instead of an `<img>`. */
export const VIDEO_THUMBNAIL_EXTENSIONS = ["mp4"];

/** The lowercase extension of a path, without the dot ("" if none). */
export function fileExtension(path: string): string {
    const match = /\.([^./\\]+)$/.exec(path);
    return match ? match[1].toLowerCase() : "";
}

/** Whether a thumbnail path is a video (drawn with `<video>`). */
export function isVideoThumbnail(path: string): boolean {
    return VIDEO_THUMBNAIL_EXTENSIONS.includes(fileExtension(path));
}

/**
 * Picks the thumbnail for a scene folder.
 *
 * Looks in `sceneDir` first, then in each parent folder up to (but not including) the `src/Scenes` root, so
 * `Examples/Lighting/Basic` uses `Examples/Lighting/thumbnail.png` unless it has its own. If one
 * folder has several thumbnails, {@link THUMBNAIL_EXTENSION_PREFERENCE} decides.
 *
 * @param keys - `require.context` keys, relative to `src/Scenes`, like "./Examples/Particles/thumbnail.png".
 * @param sceneDir - the scene's folder relative to `src/Scenes`, like "Examples/Particles".
 * @returns the chosen key, or undefined if no folder on the way up has a thumbnail.
 */
export function pickThumbnail(keys: string[], sceneDir: string): string | undefined {
    // Index the keys by folder, normalized to "a/b" with no leading "./" or trailing slash.
    const byFolder = new Map<string, string[]>();
    for (const key of keys) {
        const normalized = key.replace(/\\/g, "/").replace(/^\.\//, "");
        const slash = normalized.lastIndexOf("/");
        const folder = slash >= 0 ? normalized.slice(0, slash) : "";
        if (!byFolder.has(folder)) {
            byFolder.set(folder, []);
        }
        byFolder.get(folder)!.push(key);
    }

    const segments = sceneDir.split("/").filter((s) => s.length > 0);
    for (let n = segments.length; n >= 1; n--) {
        const candidates = byFolder.get(segments.slice(0, n).join("/"));
        if (candidates === undefined || candidates.length === 0) {
            continue;
        }
        // The best-ranked extension wins; unknown extensions rank last.
        const rank = (key: string) => {
            const index = THUMBNAIL_EXTENSION_PREFERENCE.indexOf(fileExtension(key));
            return index < 0 ? THUMBNAIL_EXTENSION_PREFERENCE.length : index;
        };
        return [...candidates].sort((a, b) => rank(a) - rank(b))[0];
    }
    return undefined;
}
