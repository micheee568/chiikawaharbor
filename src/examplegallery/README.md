# examplegallery

The example gallery: a page of cards, one per example scene, that you can open one at a time. Run it with
`npm run start-examplegallery` (a dev server) or build it with `npm run build-examplegallery` (a static site in
`build-examplegallery/` that works from any folder on any static web host).

Each card links to `./?scene=<id>`, which reloads the page with that scene (one scene per page load, because the app
state can only be created once). Outside full-window mode the scene shows a "Back to Gallery" link above it.

**Adding your own scene** (for example, to host your project): add an entry to `EXAMPLE_GALLERY_SCENES` in
`ExampleGalleryScenes.ts` with `section: "my-project"`, and put a `thumbnail.png` (about 640×360) in your scene's
folder. Then `npm run build-examplegallery` and upload the `build-examplegallery/` folder.

## Contents:
- [./components/](./components/README.md): The landing page: sections of scene cards with thumbnails, and the scene-not-found page.
- [./__tests__/](./__tests__/README.md): Tests for the example registry, section grouping and thumbnail selection.
- [./ExampleGalleryScenes.ts](./ExampleGalleryScenes.ts): The example registry (`EXAMPLE_GALLERY_SCENES`: each scene's id, title, description, folder, section and lazy `load()`), its sections, and the gallery's config.
- [./ExampleGalleryMain.tsx](./ExampleGalleryMain.tsx): The example gallery build's app; `../index.tsx` loads it when `REACT_APP_ANIGRAPH_ENTRY=examplegallery`.
- [./GalleryApp.tsx](./GalleryApp.tsx): `loadGalleryApp(config)`: shows the landing page, or loads and boots (once) the scene named by `?scene=<id>`.
- [./GalleryTypes.ts](./GalleryTypes.ts): The types: a scene entry, a section's display info, and a gallery's config.
- [./GallerySections.ts](./GallerySections.ts): Groups scenes into sections, by their `section` field or their folder (`groupScenesBySection`).
- [./GalleryThumbnails.ts](./GalleryThumbnails.ts): Finds every `../Scenes/**/thumbnail.{jpg,jpeg,png,gif,mp4}` at compile time with webpack's `require.context`, and gives each scene its thumbnail URL (`thumbnailFor`).
- [./GalleryThumbnailPick.ts](./GalleryThumbnailPick.ts): Picks a scene's thumbnail (its folder first, then parent folders; an extension preference), without webpack, so it can be tested.
- [./GalleryBackLink.tsx](./GalleryBackLink.tsx): The "← Back to Gallery" bar that `../SceneApp.tsx` draws above a scene opened from a gallery.
