# Scenes

Scenes (applications) built on the [AniGraph](../anigraph/README.md) engine. `src/MainApp.tsx` selects which scene runs.

Start your own project by copying `FinalProjectExampleScenes/Starter` into a new folder here, renaming its classes and
giving its model classes your own `@ASerializable` names, then pointing `MainApp.tsx` at it.

The example gallery (`npm run start-examplegallery`) lists the example scenes registered in
`src/examplegallery/ExampleGalleryScenes.ts`. A scene's gallery thumbnail is a `thumbnail.png`, `.jpg`, `.jpeg`, `.gif`
or `.mp4` in its folder.

## Contents:
- [./FinalProjectExampleScenes/](./FinalProjectExampleScenes/README.md): The final project example scenes (start from `Starter`), and `common/`, the code several of them share.
