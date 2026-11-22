# characters

Simple character nodes. They stand with their origin at their feet (the center of their bottom face), so setting their height to the ground height puts them on the ground. They use a textured Blinn-Phong material from `ExampleCharacterMaterial`, so call `await ExampleCharacterMaterial.LoadShaderModel()` in `PreloadAssets` first.

- `ExampleBotModel`: a textured box. The model stores its vertices; the view just draws them.
- `ExampleCirclingBotModel`: a bot that walks around a circle on a fixed schedule (`circleRadius`, `lapsPerSecond`, `startAngle`).
- `ExamplePlayerModel`: a box with a small "hat" toward its front, so you can see which way it faces. `walk(forward, turn, dt)` turns it and moves it forward; it never changes its own height (the scene decides that). Its view builds the geometry from its `size`.

## Contents:
- [./ExampleCharacterMaterial.ts](./ExampleCharacterMaterial.ts): The characters' material: the engine's textured Blinn-Phong shader with a diffuse texture.
- [./ExampleBotModel.ts](./ExampleBotModel.ts): The bot model: a textured box.
- [./ExampleBotView.ts](./ExampleBotView.ts): Draws a bot from its model's vertices.
- [./ExampleCirclingBotModel.ts](./ExampleCirclingBotModel.ts): A bot that walks around a circle on a fixed schedule.
- [./ExamplePlayerModel.ts](./ExamplePlayerModel.ts): The player model: heading, size, and `walk`.
- [./ExamplePlayerView.ts](./ExamplePlayerView.ts): Draws the player's body and hat.
- [./index.ts](./index.ts): Exports.
