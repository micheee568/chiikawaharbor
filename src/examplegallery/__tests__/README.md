# __tests__

Jest tests for the example gallery. None of them loads `../GalleryThumbnails.ts` (Jest has no `require.context`) or
any scene's code. Run them with `CI=true npx craco test --watchAll=false src/examplegallery`.

## Contents:
- [./ExampleGalleryScenes.test.ts](./ExampleGalleryScenes.test.ts): Checks the example registry: unique, URL-safe ids; every `dir` is a scene folder; every entry names a listed section; every example scene folder is registered.
- [./GallerySections.test.ts](./GallerySections.test.ts): Tests grouping scenes into sections (order, nesting, fallback titles, `depth`, the `section` field).
- [./GalleryThumbnailPick.test.ts](./GalleryThumbnailPick.test.ts): Tests thumbnail selection: own folder, parent-folder fallback, extension preference, none found.
