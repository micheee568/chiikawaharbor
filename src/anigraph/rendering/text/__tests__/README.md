# __tests__

Jest specs for [text](../README.md). jsdom has no 2D canvas context, so most specs stub `HTMLCanvasElement.prototype.getContext` with a fake context that records its calls (`measureText` gives each character half the font's pixel size); the "without a 2D context" specs use plain jsdom.

## Contents:
- [./ATextTexture.test.ts](./ATextTexture.test.ts): `ResolveTextStyle` and `ATwoJSBaseline`; `ATextTexture` without a context (no throw, 1×1 or its `fixedSize`) and its texture settings (clamp, linear, no mipmaps, premultiplied); with a stubbed context: canvas fitted to the text plus padding, drawing at the pixel ratio, redraw-only-on-change, `onSizeChange` (fires on resize only; resize disposes the GPU texture), `fixedSize` anchoring, background fill, and the `toJSON`/`fromJSON` round trip; `createMaterial` (registered model, premultiplied/transparent/no depth write/unlit, settings kept through `AMaterial.fromJSON`); and `ShaderManager.RegisterShaderSource`.
- [./ATextTextureDPRWatch.test.ts](./ATextTextureDPRWatch.test.ts): The devicePixelRatio watch (in its own file because it installs once per module): with a stubbed `matchMedia`, a ratio change redraws live textures at the new ratio (same CSS size), re-arms the `(resolution: Ndppx)` query, and skips disposed textures.
