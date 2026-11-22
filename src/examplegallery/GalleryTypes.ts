import type {AppClassesSpec} from "../anigraph";

/**
 * One scene in a gallery build.
 */
export interface GallerySceneEntry {
    /** URL id, used as `?scene=<id>`. Stable and URL-safe (lowercase letters, digits and dashes). */
    id: string;
    /** The card's title. */
    title: string;
    /** One or two sentences for the card. */
    description: string;
    /**
     * The scene's folder relative to `src/Scenes`, e.g. "FinalProjectExampleScenes/Starter". The folder (or a parent)
     * is searched for the scene's thumbnail (see `GalleryThumbnails.ts`). Unless `section` is set, its first folder
     * also picks the gallery section (see `GallerySections.ts`).
     */
    dir: string;
    /**
     * Optional section key (a key of the gallery's section list, e.g. "rendering"). When set, it overrides the
     * folder-based section, so scenes that share one top folder can still be split into sections.
     */
    section?: string;
    /**
     * Lazily loads the scene's `AppClasses` (the default export of its `index.ts`). Each entry must use a literal
     * `import("../Scenes/...")` so webpack makes one chunk per scene, and the landing page loads no scene code.
     */
    load: () => Promise<{ default: AppClassesSpec }>;
}

/**
 * Display info for one gallery section.
 */
export interface GallerySectionInfo {
    /** The section heading, e.g. "Getting Started". */
    title: string;
    /** One optional line under the heading. */
    description?: string;
}

/**
 * Everything a gallery build needs: its title, its scenes, and its sections (titles and order). The example gallery
 * (`ExampleGalleryMain.tsx`) passes one of these to `loadGalleryApp` (`GalleryApp.tsx`).
 */
export interface GalleryConfig {
    /** The landing page's heading and the page title. */
    title: string;
    /** The scenes, in display order within each section. */
    scenes: GallerySceneEntry[];
    /** Known sections in display order, keyed by section key (see `groupScenesBySection`). */
    sections: Record<string, GallerySectionInfo>;
    /** How many folder levels under `src/Scenes` make a section, for scenes without a `section` field. Default 1. */
    sectionDepth?: number;
    /** Optional text under the landing page's heading. */
    intro?: string;
}

/** The entry with this id in `scenes`, or undefined. */
export function findGalleryScene(scenes: GallerySceneEntry[], id: string): GallerySceneEntry | undefined {
    return scenes.find((entry) => entry.id === id);
}
