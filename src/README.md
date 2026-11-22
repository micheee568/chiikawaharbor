# src

Source root: the AniGraph engine, the final project example scenes, and the app shell that runs them.

## Contents:
- [./anigraph/](./anigraph/README.md): The AniGraph engine itself — scene graph, math, rendering, interaction, and starter classes.
- [./Component/](./Component/README.md): App-level React components used by `SceneApp.tsx` to lay out the canvas and GUI.
- [./examplegallery/](./examplegallery/README.md): The example gallery build (`npm run start-examplegallery` / `build-examplegallery`): the example registry, sections, compile-time thumbnails, the landing page, the `?scene=` loader and the "Back to Gallery" link.
- [./Scenes/](./Scenes/README.md): Scenes built on AniGraph: the final project example scenes, and your own.
- [./Tests/](./Tests/README.md): A scratch Jest file and shared custom Jest matchers. (Engine tests live in `__tests__/` folders under `anigraph/`.)
- [./MainApp.tsx](./MainApp.tsx): Root React component of the normal build. Selects which scene's `AppClasses` to run (via commented-out imports) and boots it with `createSceneApp`.
- [./SceneApp.tsx](./SceneApp.tsx): `createSceneApp(AppClasses, options)`: builds a scene's app state, render windows and control panel and returns the component that lays out the canvas/GUI. Shared by `MainApp.tsx` and the example gallery (`examplegallery/GalleryApp.tsx`); draws the "Back to Gallery" link in a gallery build, and the scene's `Description` (from its `index.ts`) above the render window outside full-window mode. Call once per page (the app state is a singleton).
- [./AppConfigs.ts](./AppConfigs.ts): `MainAppConfigs` (`USE_STRICT_MODE`), read by `index.tsx`. Side-effect free, so the gallery build can read it without booting `MainApp`'s scene.
- [./index.tsx](./index.tsx): App entry point. Imports fonts, then loads `MainApp` or the example gallery (`REACT_APP_ANIGRAPH_ENTRY=examplegallery`), and mounts it into the `#root` DOM element via React's `createRoot`.
- [./index.css](./index.css): Global CSS reset and base page/body styling.
- [./decs.d.ts](./decs.d.ts): TypeScript ambient declarations: the part of webpack's `require.context` used by `examplegallery/GalleryThumbnails.ts`.
- [./react-app-env.d.ts](./react-app-env.d.ts): Create React App's default type-reference declaration file.
