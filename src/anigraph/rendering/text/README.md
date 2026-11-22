# text

Text for the Three.js backend. The core is `ATextTexture`, an [`ATexture`](../ATexture.ts) that draws one line of text into its own `<canvas>`. It is only a texture: you choose the geometry (usually a quad), the units (world units or pixels), and the draw order. Two.js text is in [../twojs/graphicelements/](../twojs/graphicelements/README.md) (`ATwoJSTextGraphic`), and shares the `ATextFontStyle` type defined here.

## Contents:
- [./__tests__/](./__tests__/README.md): Jest specs for this folder.
- [./ATextStyle.ts](./ATextStyle.ts): The style types: `ATextFontStyle` (family, weight, size, color, align, baseline; shared with Two.js), `ATextStyle` (adds background, padding, line height, baseline offset, fixed canvas size), and `ATextStyleResolved` (the plain-JSON form `ATextTexture` stores and saves). Also `DEFAULT_TEXT_STYLE`, `ResolveTextStyle`, `TextColorToCSS`, and `ATwoJSBaseline` (`"alphabetic"` → Two.js's `"baseline"`).
- [./ATextTexture.ts](./ATextTexture.ts): `ATextTexture`. `setText`/`setStyle` redraw only on change; `aspect`, `pixelWidth`/`pixelHeight`, `cssWidth`/`cssHeight`, `dpr`; `onSizeChange` (a callback switch to `subscribe`); `createMaterial()` (the engine text material); `setDPR`, `setMipmaps`, `redraw`, `dispose`; `fromJSON` redraws from the saved text and style. Also `GetTextMaterialModel()` and `TEXT_SHADER_NAME`: the text shader (inline GLSL, registered with `ShaderManager.RegisterShaderSource`) and its material model, created on first use and registered in `AssetManager.materials`.

## Using it

On a quad sized in world units (a label in the scene):

```ts
const label = new ATextTexture("p₀", {fontSize: 32, color: "#ffffff"});   // fontSize sets sharpness here
const quad = AGraphicElement.CreateSimpleQuad(label.createMaterial());      // centered unit square
const h = 0.2;                                                             // quad height in world units
const fit = () => quad.setTransform(Mat4.Scale3D([h*label.aspect, h, 1]));
fit();
this.subscribe(label.onSizeChange(fit));    // the aspect changes when the text does
label.setText("p₁");
```

If the text changes but the shape shouldn't, give it a `fixedSize` (the canvas, and so the aspect, never changes; long text is clipped) and bake the size into the geometry once (a plane mesh sized from `fixedSize`).

In a pixel overlay (HUD text that stays the same size on screen), scale the quad to `cssWidth × cssHeight` in a graph drawn through an `APixelOverlay` camera (one unit = one CSS pixel; see [../../scene/APixelOverlay.ts](../../scene/APixelOverlay.ts)). A bottom-left-anchored `THREE.PlaneGeometry` (translated by half its size) makes positioning by corner easy.

## Background notes

- **Materials must blend premultiplied.** The texture is uploaded with `premultiplyAlpha = true` (straight-alpha text gets a dark fringe under linear filtering). `createMaterial()` uses `premultipliedAlpha: true` with normal blending, i.e. `ONE, ONE_MINUS_SRC_ALPHA`. The built-in `textured2D` material does not (it blends straight alpha), so text shown with it gets darker, thinner edges.
- **Color.** three.js r142 has no color management here: CSS (sRGB) colors are drawn and sampled raw, so they come out as written. Revisit if three.js is upgraded with color management on.
- **Draw order.** The renderer doesn't sort objects (`sortObjects = false`), and the text material doesn't write depth. Add labels after what they label, set `renderOrder`, or draw them in an overlay pass.
- **Pixel ratio.** Text is drawn at `devicePixelRatio`. A media-query watch calls `ATextTexture.RefreshAll()` when the ratio changes (e.g. the window moves to another display), and `APixelOverlay.FitCamera` calls it on resize. Live textures are tracked with `WeakRef`s, so textures that are never disposed don't leak.
- **Jest.** jsdom has no 2D canvas context. Without one, an `ATextTexture` keeps its text and style but never draws; its size is its `fixedSize` if it has one, 1×1 otherwise. The canvas is wrapped in valtio's `ref()`, because a material keeps its texture uniforms in reactive state and valtio would otherwise deep-copy the canvas element (under jsdom, the whole DOM).
- **Why there is no `ATextGraphic`.** A quad-owning text graphic was planned only if scenes kept repeating the quad-and-resize code. They didn't (most labels use a fixed size on their own mesh; few quads follow the texture's size), so the recipe above is the documented way instead.
