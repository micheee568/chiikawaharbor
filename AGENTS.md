# Notes for coding tools

This file contains instructions for AI coding agents working in this repository.

## About this repo
- Install with `yarn install`; run with `yarn start` (the scene chosen in `src/MainApp.tsx`) or
  `yarn start-examplegallery`. Type-check with `npx tsc --noEmit -p tsconfig.json`.
- The engine is in `src/anigraph/`; example scenes are in `src/Scenes/FinalProjectExampleScenes/`. z is up.

## Conventions for new code
These apply to every class added after the starter code, wherever it goes. Classes already in the starter keep their
existing docstrings and labels; don't change those.

1. Always write docstrings and comments to explain code.
2. **Scene folder tag.** Every class docstring starts with a `@scenefolder <SceneFolder>` line, where `<SceneFolder>`
   is the name of the folder under `src/Scenes/` that the class is written for. Tooling groups classes by scene with it.
3. **Labels.** `@ASerializable` and `@ALabel` labels are the class name, `@`, and the scene folder, for example
   `@ASerializable("BuoyModel@HarborBuoys")`. Interaction modes keep plain labels.

```ts
/**
 * @scenefolder HarborBuoys
 * A buoy that bobs on the water.
 */
@ASerializable("BuoyModel@HarborBuoys")
export class BuoyModel extends ANodeModel3D { ... }
```
