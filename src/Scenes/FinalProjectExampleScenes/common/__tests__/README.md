# __tests__

Jest tests for the shared code. Run them with `CI=true npx craco test --watchAll=false src/Scenes/FinalProjectExampleScenes`.

## Contents:
- [./TerrainGrid.test.ts](./TerrainGrid.test.ts): The terrain's point-to-texel mapping: corners, rounding to the nearest vertex, clamping, and its inverse.
- [./GroundPicking.test.ts](./GroundPicking.test.ts): Intersecting a cursor ray with a horizontal plane.
