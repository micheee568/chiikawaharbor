import {ARenderTarget} from "./ARenderTarget";

/**
 * Two render targets used in turn, for feedback effects (trails, GPU simulation, a mirror that shows itself): each
 * frame a pass reads last frame's result from `read` and writes this frame's into `write`, then `swap()` exchanges
 * them. WebGL can't sample a texture while rendering into it, which is why two targets are needed.
 *
 * Render passes understand ping-pong targets directly: a pass whose `renderTarget` is an `APingPongTarget` renders
 * into `write`, an `inputs` entry that is an `APingPongTarget` binds `read`'s texture, and a pass with
 * `autoSwap: true` calls `swap()` after it renders.
 *
 * Both targets must have the same size and format. Register both with the scene controller
 * (`addRenderTarget(name, target)`) if you want them freed with the scene and listed in the debug view;
 * `AGLSceneController.addPingPongTarget` does that for you.
 */
export class APingPongTarget {
    /** The name the pair was created with (each target is named `<name>.a` / `<name>.b` by `addPingPongTarget`). */
    name: string;
    protected _targets: [ARenderTarget, ARenderTarget];
    protected _readIndex: number = 0;

    constructor(name: string, a: ARenderTarget, b: ARenderTarget) {
        this.name = name;
        this._targets = [a, b];
    }

    /** The target holding the previous result (sample from this one). */
    get read(): ARenderTarget {
        return this._targets[this._readIndex];
    }

    /** The target to render into this frame. */
    get write(): ARenderTarget {
        return this._targets[1 - this._readIndex];
    }

    /** Both targets, `[a, b]` in creation order (not read/write order). */
    get targets(): [ARenderTarget, ARenderTarget] {
        return this._targets;
    }

    /** Exchanges `read` and `write`. Call once per frame, after the pass that writes has rendered. */
    swap(): void {
        this._readIndex = 1 - this._readIndex;
    }

    /** Resizes both targets. */
    setSize(width: number, height: number): void {
        this._targets.forEach(t => t.setSize(width, height));
    }

    /** Frees both targets. */
    dispose(): void {
        this._targets.forEach(t => t.dispose());
    }
}
