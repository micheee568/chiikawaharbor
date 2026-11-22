# Triangulation

Splitting a shape into triangles with an npm package, and drawing the result as a wireframe.

**What you see:** a square lying on the ground (the xy plane), filled with 100 random points and split into triangles, drawn as light-blue lines on a black background. **Resample** in the control panel picks 100 new points. Drag to orbit the camera, scroll to zoom, and fly with W/A/S/D and R/F (Debug mode). Shift+P prints the camera's pose to the console.

## How it works
1. `RandomPointsInSquare` (in `TriangulateSquare.ts`) picks 100 random points strictly inside the square, a little away from its sides.
2. `TriangulateSquare` passes three things to [cdt2d](https://github.com/mikolalysenko/cdt2d), which computes a *constrained Delaunay triangulation*:
   - **points**: the square's 4 corners (indices 0 to 3), then the 100 random points;
   - **edges**: the square's 4 sides, as pairs of corner indices. These are *constraints*: each one is guaranteed to be an edge of the result;
   - **options**: `{exterior: false}`, which drops triangles outside the boundary the constraints make.

   It returns a list of triangles, each as three indices into the points.
3. `TriangulatedSquareModel` makes one mesh vertex per point (the 2D point (x, y) becomes (x, y, 0)) and one mesh triangle per cdt2d triangle. Its material, from the engine's `rgba` shader, has `wireframe = true`, so three.js draws each triangle's edges instead of filling it.

Things to notice:
- **Delaunay** means no point lies inside the circle through any triangle's three corners. That avoids long, thin triangles where it can (points that happen to land close together still make small or thin ones).
- **Constraints:** for a convex shape like this square, the sides would be edges even without constraints (the edges around the outside of a point set always are). Constraints matter for shapes with dents or holes, and for edges you need inside a shape; the constrained triangulation is then as close to Delaunay as those edges allow.
- **Counting triangles:** for n points inside a convex boundary with h corners, every triangulation has 2n + h − 2 triangles: 202 here. The test in `__tests__` checks it.
- **cdt2d's assumptions:** no repeated points, constraint edges that don't cross, and no point lying on a constraint edge. That's why the random points stay a small margin away from the sides. For messier input, its README suggests cleaning it first with the `clean-pslg` package.
- **Using an npm package from TypeScript:** `cdt2d` is listed in `package.json` (added with `yarn add cdt2d`). It has no TypeScript types of its own, so `src/decs.d.ts` declares its one function (`declare module "cdt2d"`). A package that ships types, or has a `@types/...` package, needs no declaration.
- **Wireframe is a material setting:** with `material.wireframe = false`, the same mesh is drawn as solid triangles. The `rgba` shader ignores lights, so the scene has none.

Not included: triangulating shapes with holes or dents (add more constraint edges; `{exterior: false}` then drops the triangles outside), refining a mesh by adding points until its triangles are well shaped, and picking or editing points with the mouse.

## Contents:
- [./nodes](./nodes/README.md): The triangulated square node.
- [./__tests__](./__tests__/README.md): Tests for the triangulation math.
- [./TriangulateSquare.ts](./TriangulateSquare.ts): The random points and the call to cdt2d, with no engine classes.
- [./TriangulationSceneModel.ts](./TriangulationSceneModel.ts): The Resample button, the camera, and the square.
- [./TriangulationSceneController.ts](./TriangulationSceneController.ts): The square's model→view spec, and the Debug camera mode.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
