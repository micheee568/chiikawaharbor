# common

Nodes and an interaction mode shared by several example scenes. Use them in your own project, copy them, or change them freely. Each one is a model/view pair: the **model** holds the state and behavior, and the **view** draws it (see the `Starter` scene for the pattern).

Coordinates in all the examples: **z is up**, and the ground is the xy plane.

## Contents:
- [./terrain](./terrain/README.md): A height-map terrain, with sinusoidal heights and a nearest-neighbor height lookup for characters.
- [./characters](./characters/README.md): A textured box "bot" and a player that walks where you steer it.
- [./particles](./particles/README.md): Two particle systems: spheres that orbit their parent, and an instanced stream of quads that travel in a line.
- [./interactionmodes](./interactionmodes/README.md): Walk mode (steer the player with held keys, with a camera that follows it) and the math for finding the ground point under the cursor.
- [./__tests__](./__tests__/README.md): Tests for the terrain's height lookup and the cursor-ray math.
- [./index.ts](./index.ts): Exports everything above, so scenes can import from `../common`.
