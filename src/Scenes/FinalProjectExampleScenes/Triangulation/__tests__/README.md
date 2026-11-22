# __tests__

Tests for the Triangulation scene. Run them with `CI=true npx craco test --watchAll=false src/Scenes/FinalProjectExampleScenes/Triangulation`.

## Contents:
- [./TriangulateSquare.test.ts](./TriangulateSquare.test.ts): The random points stay inside the square; 4 corners plus 100 points give 202 triangles that use every point, cover the square's area exactly, and keep its four sides as edges.
