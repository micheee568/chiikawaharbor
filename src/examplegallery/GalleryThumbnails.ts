import type {GallerySceneEntry} from "./GalleryTypes";
import {isVideoThumbnail, pickThumbnail} from "./GalleryThumbnailPick";

/**
 * Every `thumbnail.{jpg,jpeg,png,gif,mp4}` under `src/Scenes`, found by webpack at compile time. Each match is
 * emitted as a static asset (CRA's image and catch-all asset rules handle these types), and `thumbnailContext(key)`
 * gives its URL. A scene with no thumbnail simply has no key; nothing fails. In `npm run start-examplegallery`, webpack
 * watches the folders, so a newly added thumbnail shows up on reload.
 *
 * Not imported by any test: Jest has no `require.context`. The selection logic lives in `GalleryThumbnailPick.ts`.
 */
const thumbnailContext = require.context("../Scenes", true, /[\\/]thumbnail\.(jpe?g|png|gif|mp4)$/i);
const THUMBNAIL_KEYS: string[] = thumbnailContext.keys();

/** A scene's thumbnail: the URL of the emitted file, and whether to draw it as a video. */
export interface GalleryThumbnail {
    url: string;
    isVideo: boolean;
}

/**
 * The thumbnail for a gallery scene, from its folder or the nearest parent folder that has one (see
 * `pickThumbnail`), or undefined if there is none.
 */
export function thumbnailFor(entry: GallerySceneEntry): GalleryThumbnail | undefined {
    const key = pickThumbnail(THUMBNAIL_KEYS, entry.dir);
    if (key === undefined) {
        return undefined;
    }
    // Asset modules export the URL itself; be tolerant of an ES-module-style `default` too.
    const mod = thumbnailContext(key);
    const url: string = typeof mod === "string" ? mod : mod?.default;
    return {url, isVideo: isVideoThumbnail(key)};
}
