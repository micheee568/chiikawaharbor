# __tests__

Jest specs for [graphicobject](../README.md).

## Contents:
- [./AGraphicElement.test.ts](./AGraphicElement.test.ts): Checks that `AGraphicElement.setColor` changes the color of a material with a `color` property (such as `MeshBasicMaterial`), plus its opacity; and that `setVerts` gives each new index attribute a higher `version` than the last (so three.js rebuilds a wireframe material's edges).
