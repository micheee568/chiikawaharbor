# nodes

The RenderToTexture scene's own node classes.

## Contents:
- [./ScreenModel.ts](./ScreenModel.ts): A flat, upright rectangle with texture coordinates and an unlit material that shows one texture (`setPicture`); the scene shows the second camera's render target on it.
- [./PacingBotModel.ts](./PacingBotModel.ts): A bot that walks back and forth on a fixed schedule; the second camera can aim at it.
- [./index.ts](./index.ts): Exports both classes.
