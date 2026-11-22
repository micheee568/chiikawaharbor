/**
 * @file The coordinate conventions a camera can give a Two.js (SVG) window, and the pure math that maps world
 * coordinates to canvas pixels for each. {@link ACameraModel2D} stores the convention (`twoJSConvention`) and wraps
 * these functions; `ATwoJSSceneView` applies the resulting transform once, to its root `Two.Group`, so node views never
 * convert coordinates themselves.
 */
import {V2, Vec2} from "../../math/linalg";

/**
 * How a camera maps world coordinates to a Two.js window's canvas pixels. Three.js windows ignore it.
 *
 * - `PIXELS` (the default, and what every Two.js scene used before conventions existed): 1 world unit = 1 pixel at
 *   zoom 1, origin at the canvas's top-left corner, y pointing down. The camera's position is a pixel offset and its
 *   zoom a scale factor: `pixel = (world - position) * zoom`. Zoom pivots on the camera position, drawn at the
 *   top-left corner.
 * - `WORLD_Y_UP`: the Three.js 2D convention. The camera's position is drawn at the canvas center, y points up, and
 *   the camera's orthographic half-height (`(top - bottom) / 2`, divided by zoom) fills half the canvas height.
 *   Text drawn in this convention is counter-flipped so it stays readable.
 * - `WORLD_Y_DOWN`: the same as `WORLD_Y_UP` but without the y-flip (world +y points down the screen). A top-down plan
 *   of a y-up 3D world uses it: looking down -y with +x to the right, world +z points down the screen.
 */
export enum TwoJSConvention {
    PIXELS = "PIXELS",
    WORLD_Y_UP = "WORLD_Y_UP",
    WORLD_Y_DOWN = "WORLD_Y_DOWN",
}

/** What the world-to-pixel mapping depends on: the camera's 2D position, its zoom, and its orthographic half-height. */
export interface TwoJSCameraParams {
    /** The camera's position (the translation of its transform), in world units. */
    position: Vec2;
    /** The camera's zoom (`camera.zoom`). */
    zoom: number;
    /** Half the height of the camera's orthographic view box at zoom 1, `(top - bottom) / 2`, in world units. */
    halfHeight: number;
}

/**
 * The transform to put on a Two.js window's root group so that its children, drawn in world coordinates, land at the
 * right canvas pixels: `pixel = translation + scale * world` (component-wise). `scale.x === scale.y` except under
 * `WORLD_Y_UP`, where `scale.y` is negative (the y-flip).
 */
export interface TwoJSRootTransform {
    translation: Vec2;
    scale: Vec2;
}

/** Pixels per world unit for the world conventions: `zoom * H / (2 * halfHeight)`. */
export function TwoJSPixelsPerWorldUnit(params: TwoJSCameraParams, height: number): number {
    return params.zoom * height / (2 * params.halfHeight);
}

/**
 * Returns the root-group transform for `convention`, for a `width x height` canvas (see {@link TwoJSRootTransform}).
 * `PIXELS` ignores the canvas size and gives today's mapping: `translation = -position * zoom`, `scale = zoom`.
 */
export function TwoJSRootTransformFor(convention: TwoJSConvention, params: TwoJSCameraParams, width: number, height: number): TwoJSRootTransform {
    const c = params.position;
    if (convention === TwoJSConvention.PIXELS) {
        const z = params.zoom;
        return {translation: V2(-c.x * z, -c.y * z), scale: V2(z, z)};
    }
    const s = TwoJSPixelsPerWorldUnit(params, height);
    const sy = convention === TwoJSConvention.WORLD_Y_UP ? -s : s;
    return {translation: V2(width / 2 - s * c.x, height / 2 - sy * c.y), scale: V2(s, sy)};
}

/** Maps world point `p` to canvas pixels under `convention` (applies {@link TwoJSRootTransformFor}). */
export function TwoJSWorldToPixel(convention: TwoJSConvention, params: TwoJSCameraParams, p: Vec2, width: number, height: number): Vec2 {
    const t = TwoJSRootTransformFor(convention, params, width, height);
    return V2(t.translation.x + t.scale.x * p.x, t.translation.y + t.scale.y * p.y);
}

/** Maps canvas pixel `px` back to a world point under `convention`; the exact inverse of {@link TwoJSWorldToPixel}. */
export function TwoJSPixelToWorld(convention: TwoJSConvention, params: TwoJSCameraParams, px: Vec2, width: number, height: number): Vec2 {
    const t = TwoJSRootTransformFor(convention, params, width, height);
    return V2((px.x - t.translation.x) / t.scale.x, (px.y - t.translation.y) / t.scale.y);
}
