# Particles

Two simple particle systems.

**What you see:** a line of glowing dots traveling from left to right above the ground: they start one at a time on the left, change from yellow to blue and fade out as they go, then start over. Behind them, a cat-face bot walks around a circle with a ring of blue spheres orbiting it. Drag to orbit the camera, scroll to zoom, W/A/S/D/R/F to fly (Debug mode). Orbit around to the side of the stream: its quads keep a fixed orientation, so seen edge-on they get thin and disappear.

Controls:
- **Speed** and **Lifetime**: how fast the particles travel and how long each one travels before it starts over (so together they set the length of the line).
- **Size**: the size of each particle.
- **StartColor** and **EndColor**: the colors at the start and end of the line.
- **UseTexture**: with the soft dot texture each quad looks round; turn it off to see the squares.

Things to look at:
- **An instanced particle system** (`../common/particles/ExampleParticleStream*`): every particle is a copy of one quad, drawn in a single draw call. The number of particles is fixed when it's created (GPU memory for the copies is set aside once); particles are reused rather than created and destroyed. The view writes each particle's transform and color into the instanced graphic; opacity is packed into the transform matrix.
- **Particles on fixed schedules**: each particle's position, color and opacity are computed from the time. Nothing is simulated.
- **Transparency**: the particle material is transparent and doesn't write depth, so fading particles blend with what's behind them.
- **A particle system as a child** (`initScene`): the ring of spheres is added with `bot.addChild(ring)`, so it moves with the bot. The scene model steps every node with `getNodeModels()`, children included.

Not included: physics (gravity, forces, collisions); emitters that spray particles in random directions; particles that grow, shrink or spin; effects such as fire or smoke; and particles that face the camera (billboards).

## Contents:
- [./nodes](./nodes/README.md): The bot that walks around a circle.
- [./ParticlesSceneModel.ts](./ParticlesSceneModel.ts): Builds the ground, stream, bot and ring; copies the controls into the stream; steps every node.
- [./ParticlesSceneController.ts](./ParticlesSceneController.ts): The model→view specs and the skybox (Debug mode only).
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
