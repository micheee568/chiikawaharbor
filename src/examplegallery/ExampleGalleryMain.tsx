import React from "react";
import {loadGalleryApp} from "./GalleryApp";
import {EXAMPLE_GALLERY_CONFIG} from "./ExampleGalleryScenes";

/**
 * The example gallery build's app (`npm run start-examplegallery` / `npm run build-examplegallery`; `index.tsx` loads
 * this instead of `MainApp.tsx`). It shows the example scenes listed in `ExampleGalleryScenes.ts`.
 */
export function loadExampleGalleryApp(): Promise<React.FC> {
    return loadGalleryApp(EXAMPLE_GALLERY_CONFIG);
}
