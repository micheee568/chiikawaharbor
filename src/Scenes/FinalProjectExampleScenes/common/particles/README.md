# particles

Two particle systems. In both, particles follow **fixed schedules**: each particle's position is computed from the time, not simulated step by step.

- `ExampleOrbitParticlesModel`: a few spheres circling their node's origin. Attach it to another node and the ring moves with it. One graphic per sphere; fine for a handful.
- `ExampleParticleStreamModel`: particles that start one at a time from a point, travel in a straight line, change color and fade out, then go back to the start. It is **instanced**: one graphic draws every particle in a single draw call, so many particles are cheap. Its material is transparent and doesn't write depth, so the see-through parts of a quad don't hide what's behind it.

Not included: physics (gravity, forces, collisions); emitters that spray particles in random directions; particles that grow, shrink or spin; effects such as fire or smoke; and quads that turn to face the camera (billboards). The stream's quads keep a fixed orientation; orbit the camera to the side and they turn edge-on.

## Contents:
- [./ExampleOrbitParticlesModel.ts](./ExampleOrbitParticlesModel.ts): The orbiting spheres' model; sends one event after moving all its particles.
- [./ExampleOrbitParticlesView.ts](./ExampleOrbitParticlesView.ts): Draws one sphere per particle.
- [./ExampleParticleStreamModel.ts](./ExampleParticleStreamModel.ts): The stream's model: each particle's position, color and opacity as functions of the time.
- [./ExampleParticleStreamView.ts](./ExampleParticleStreamView.ts): Writes each particle's transform and color (with opacity) into one instanced graphic.
- [./index.ts](./index.ts): Exports.
