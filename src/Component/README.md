# Component

App-level React components used by `SceneApp.tsx` (for `MainApp.tsx` and the gallery builds in [../examplegallery/](../examplegallery/README.md)) to lay out the canvas and GUI. (Framework-level components live in [../anigraph/components/](../anigraph/components/README.md).)

## Contents:
- [./__tests__/](./__tests__/README.md): Tests for the scene description panel.
- [./examplecode/](./examplecode/README.md): Example scene-population code (`InitSceneExampleCode.ts` builds simple RGB triangle nodes).
- [./AContextComponent.tsx](./AContextComponent.tsx): Backend switch: renders `AGLContextComponent` or `ATwoJSContextComponent` for a given `ARenderWindow` based on the scene controller's `contextType`.
- [./MainComponent.tsx](./MainComponent.tsx): Bootstrap card that hosts the render window canvas (via `AContextComponent`) with a header slot for children.
- [./MultiWindowLayout.tsx](./MultiWindowLayout.tsx): Lays out a multi-window app (a scene whose `AppClasses` lists `RenderWindows`): one card per render window, side by side in one bootstrap row (stacked on narrow screens), each card sized and ordered (CSS `order`) by the window's current layout (`AppState.getRenderWindowLayout`, starting from the spec's `layout`). It re-renders when the scene calls `AppState.setRenderWindowLayout`, then makes every window re-measure its canvas. Used by `MainApp.tsx` instead of `MainComponent` for such scenes.
- [./DefaultAppComponent.tsx](./DefaultAppComponent.tsx): Simple Bootstrap-grid wrapper used as the root layout when a scene does not provide its own `ComponentClass`.
- [./SceneDescriptionPanel.tsx](./SceneDescriptionPanel.tsx): The panel `SceneApp.tsx` draws above the render window from a scene's `Description` (title, summary, optional `details` sections with headings and paragraphs, "Demonstrates" and "Try" lists; backticks become inline code). Not drawn in full-window mode.
- [./GUIComponent.tsx](./GUIComponent.tsx): Renders the application's custom GUI content (from `appState.getReactGUIContent()`) and re-renders when the app state signals a component update.
- [./style.ts](./style.ts): Styled-components layout definitions (`Layout`, `FullLayout`, `GUIBottomComponent`). `Layout` takes the scene's `CanvasAspect` (from its `index.ts`) as the canvas's aspect ratio outside full-window mode (default square).
- [./index.ts](./index.ts): Barrel export for the Component module.
