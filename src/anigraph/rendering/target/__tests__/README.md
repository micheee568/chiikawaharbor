# __tests__

Jest specs for [target](../README.md).

## Contents:
- [./ARenderTarget.test.ts](./ARenderTarget.test.ts): Checks that `ARenderTarget.release()` disposes the target without throwing, the default and explicit texture filters, the float and 8-bit constructors, `withDepth`, `setSize` keeping the texture wrappers, managed resizing (`resizeToDrawingBuffer`), and that `dispose` is safe to call twice. (`APingPongTarget` is tested in `scene/__tests__/ARenderPass.test.ts` and `AGLSceneController.test.ts`, with the passes that use it.)
