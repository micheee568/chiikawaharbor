import React from "react";
import {createRoot} from 'react-dom/client'
import "@fontsource/anonymous-pro";

import {MainAppConfigs} from "./AppConfigs";


const container = document.getElementById("root");
const root =createRoot(container as HTMLElement);

/**
 * Whether to render the app inside `<React.StrictMode>`, set by `MainAppConfigs.USE_STRICT_MODE` in AppConfigs.ts
 * (false if it isn't set). In development, StrictMode runs every effect twice. That breaks leva's `useToggle`: the
 * control panel keeps the height it had at first render, so controls added afterward are clipped. Leave it off
 * unless you are specifically checking for StrictMode problems.
 */
const useStrictMode = MainAppConfigs?.USE_STRICT_MODE ?? false;

/**
 * Loads the app component for this build. `npm start` / `npm run build` load `MainApp.tsx` (the scene chosen by its
 * `import AppClasses` line). `npm run start-examplegallery` / `npm run build-examplegallery` set
 * `REACT_APP_ANIGRAPH_ENTRY=examplegallery` and load the example gallery (`examplegallery/ExampleGalleryMain.tsx`)
 * instead.
 *
 * Both are dynamic imports so that only one of them is ever evaluated: importing `MainApp.tsx` boots its scene and
 * creates the app state, which can only happen once per page, so the gallery must never load it.
 */
async function loadApp(): Promise<React.ComponentType> {
    if (process.env.REACT_APP_ANIGRAPH_ENTRY === "examplegallery") {
        const {loadExampleGalleryApp} = await import("./examplegallery/ExampleGalleryMain");
        // The gallery picks (and boots, at most once) the scene named by ?scene= before anything renders.
        return loadExampleGalleryApp();
    }
    return (await import("./MainApp")).default;
}

loadApp().then((App) => {
    root.render(
        useStrictMode ? (
            <React.StrictMode>
                <App />
            </React.StrictMode>
        ) : (
            <App />
        ),
    );
});
