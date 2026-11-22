/**
 * @file Pure helpers that convert between a point on the terrain and the height-map pixel ("texel") stored for it.
 * Nothing here touches the GPU or the scene, so it is easy to test (see `__tests__/TerrainGrid.test.ts`).
 *
 * How the terrain is laid out (see {@link ExampleTerrainModel}):
 * - The terrain is a `width` x `height` rectangle in the xy plane, centered on the origin, made of
 *   `widthSegments` x `heightSegments` quads. So it has `(widthSegments+1)` x `(heightSegments+1)` vertices.
 * - The height map has exactly one texel per vertex. Texel `(i, j)` (column `i`, row `j`) holds the height of the
 *   vertex at `x = (i/(mapWidth-1) - 0.5)*width`, `y = (j/(mapHeight-1) - 0.5)*height`. Row 0 is the bottom edge
 *   (`y = -height/2`), column 0 the left edge (`x = -width/2`).
 * - The terrain's vertex shader (`public/shaders/exampleterrain/exampleterrain.vert.glsl`) reads the same texel for
 *   each vertex, so heights computed here match what is drawn at the vertices.
 */

/**
 * The column and row of the height-map texel nearest to the terrain point `(x, y)`, clamped to the map's edges.
 * This is a **nearest-neighbor** lookup: every point in a cell around a vertex gets that vertex's texel.
 * @param x, y a point in the terrain's own coordinates (world coordinates if the terrain has no transform)
 * @param width, height the terrain's size in world units
 * @param mapWidth, mapHeight the height map's size in texels (segments + 1 in each direction)
 * @returns `[column, row]`, integers in `[0, mapWidth-1]` and `[0, mapHeight-1]`
 */
export function NearestTerrainTexel(x: number, y: number, width: number, height: number,
                                    mapWidth: number, mapHeight: number): [number, number] {
    // Where the point is across the terrain, from 0 at the left/bottom edge to 1 at the right/top edge.
    const u = x / width + 0.5;
    const v = y / height + 0.5;
    // The nearest texel: scale to texel units and round. Clamp so points off the terrain use its edge.
    const clamp = (k: number, n: number) => Math.min(n - 1, Math.max(0, k));
    return [clamp(Math.round(u * (mapWidth - 1)), mapWidth), clamp(Math.round(v * (mapHeight - 1)), mapHeight)];
}

/**
 * The terrain point (in the terrain's own coordinates) whose height texel `(i, j)` stores: the position of the vertex
 * at column `i`, row `j`. The inverse of {@link NearestTerrainTexel} for points exactly on a vertex.
 */
export function TerrainPointForTexel(i: number, j: number, width: number, height: number,
                                     mapWidth: number, mapHeight: number): [number, number] {
    return [(i / (mapWidth - 1) - 0.5) * width, (j / (mapHeight - 1) - 0.5) * height];
}
