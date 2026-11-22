import 'bootstrap/dist/css/bootstrap.min.css';
import React from "react";
import type {GalleryConfig} from "./GalleryTypes";
import {findGalleryScene} from "./GalleryTypes";
import {GalleryLanding, GallerySceneNotFound} from "./components";
import {createSceneApp} from "../SceneApp";

/**
 * The app for a gallery build, given its scenes and sections (`config`).
 *
 * - With no `?scene=` in the URL, it shows the landing page: one card per scene, grouped into sections.
 * - With `?scene=<id>`, it boots that scene, with a "Back to Gallery" link above it outside full-window mode.
 *
 * One scene per page load: the app state is a global singleton that can only be created once, so cards are plain
 * links (`./?scene=<id>`) that reload the page, and "Back to Gallery" links to `./`. Relative links keep the build
 * working from any folder on any static host.
 */

/** The landing page's URL, relative to the scene page (same `index.html`, no query). */
const GALLERY_HREF = "./";

/**
 * Picks the page for this URL and returns its component. For a scene, this loads the scene's code and boots it with
 * `createSceneApp` exactly once. `index.tsx` awaits this before the first render, so the scene is created outside
 * React (a re-render or StrictMode's doubled effects can't create it twice).
 */
export async function loadGalleryApp(config: GalleryConfig): Promise<React.FC> {
    const sceneId = new URLSearchParams(window.location.search).get("scene");
    if (sceneId === null || sceneId === "") {
        document.title = config.title;
        return function Landing() {
            return <GalleryLanding config={config}/>;
        };
    }

    const entry = findGalleryScene(config.scenes, sceneId);
    if (entry === undefined) {
        document.title = config.title;
        return function NotFound() {
            return <GallerySceneNotFound sceneId={sceneId} galleryHref={GALLERY_HREF}/>;
        };
    }

    document.title = `${entry.title} | ${config.title}`;
    const sceneModule = await entry.load();
    return createSceneApp(sceneModule.default, {galleryHref: GALLERY_HREF});
}
