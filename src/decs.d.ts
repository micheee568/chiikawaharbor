
/**
 * Webpack's compile-time directory search, `require.context` (only the parts `examplegallery/GalleryThumbnails.ts` and
 * `index.tsx` use; in "lazy" mode, calling it returns a promise for the module). Declared
 * here instead of installing `@types/webpack-env`, to avoid a new dependency for one function.
 */
interface NodeRequire {
    context(directory: string, useSubdirectories: boolean, regExp: RegExp, mode?: "sync" | "lazy"): {
        /** The matched files, as paths relative to `directory` (e.g. "./FinalProjectExampleScenes/Starter/thumbnail.png"). */
        keys(): string[];
        /** Loads a matched file; for an asset, this gives its URL. */
        (id: string): any;
    };
}

/**
 * Types for the `cdt2d` package (constrained Delaunay triangulation in 2D), which ships without its own. Only its one
 * function is declared; see `node_modules/cdt2d/README.md`. Used by the Triangulation example scene.
 */
declare module "cdt2d" {
    /** Options for {@link cdt2d}. Each one defaults to the value given in its comment. */
    interface Cdt2dOptions {
        /** Flip edges until the triangulation is Delaunay (as far as the constraints allow). Default `true`. */
        delaunay?: boolean;
        /** Return the faces inside the boundary that the constraint edges make. Default `true`. */
        interior?: boolean;
        /** Return the faces outside that boundary. Default `true`. */
        exterior?: boolean;
        /** Add a point at infinity, written as index -1 in the returned triangles. Default `false`. */
        infinity?: boolean;
    }

    /**
     * Triangulates a set of 2D points, keeping every constraint edge as an edge of the triangulation.
     * @param points The vertices, as `[x, y]` pairs. No point may be repeated.
     * @param edges Constraint edges, as pairs of indices into `points`. They must not cross each other, and no point may
     * lie inside one.
     * @param options See {@link Cdt2dOptions}.
     * @returns The triangles, each as three indices into `points`.
     */
    function cdt2d(points: number[][], edges?: number[][], options?: Cdt2dOptions): [number, number, number][];

    export = cdt2d;
}
