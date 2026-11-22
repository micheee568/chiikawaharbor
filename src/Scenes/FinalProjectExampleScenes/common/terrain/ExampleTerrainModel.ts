import * as THREE from "three";
import {ASerializable, assert, ATexture, Vec2} from "../../../../anigraph";
import type {TransformationInterface} from "../../../../anigraph";
import {ATerrainModel3D} from "../../../../anigraph/starter/nodes/terrain";
import {ADataTextureFloat1D} from "../../../../anigraph/rendering/image";
import {ExampleTerrainShaderModel} from "./ExampleTerrainShaderModel";
import {NearestTerrainTexel, TerrainPointForTexel} from "./TerrainGrid";

/**
 * # A height-map terrain
 *
 * A `width` x `height` rectangle in the xy plane (z is up), centered on the origin, whose vertices are pushed up to
 * heights stored in a **height map**: a one-channel float texture with one texel per vertex, holding each vertex's
 * height in world units. The CPU code here writes the heights; the vertex shader reads them to draw the surface; and
 * {@link getTerrainHeightAtPoint} reads them back so characters can stand on the ground.
 *
 * What to look at:
 * - `init`: creates the height map (an `ADataTextureFloat1D`, all zeros: flat) and the material.
 * - `setHeightsFromSinusoid`: writes a height for every vertex with `setPixelNN`, then calls
 *   `setTextureNeedsUpdate()` so the new data is uploaded to the GPU.
 * - `getTerrainHeightAtPoint`: a **nearest-neighbor** lookup. It returns the height of the vertex closest to the
 *   point, so a character walking across a slope moves up and down in steps (it pops up and down as it crosses from
 *   one vertex's cell to the next) instead of following the drawn surface smoothly. Following the drawn surface
 *   smoothly is something you would have to build yourself.
 *
 * Call `await ExampleTerrainModel.LoadShaderModel()` (e.g. in your scene model's `PreloadAssets`) before creating one.
 */
@ASerializable("fpexamples.common.ExampleTerrainModel")
export class ExampleTerrainModel extends ATerrainModel3D {
    /** The shared shader model, set by {@link LoadShaderModel}. All terrains make their materials from it. */
    static TerrainShaderModel: ExampleTerrainShaderModel;

    /** Loads the terrain shader (`public/shaders/exampleterrain/`). Call once, from `PreloadAssets`. */
    static async LoadShaderModel() {
        if (this.TerrainShaderModel === undefined) {
            this.TerrainShaderModel = await ExampleTerrainShaderModel.CreateModel(
                ExampleTerrainShaderModel.SHADER_NAME) as ExampleTerrainShaderModel;
        }
    }

    /** How many times the color texture repeats across the terrain. */
    texCoordScale: number = 10;

    /**
     * Creates a terrain. Model classes must be constructible with no arguments, so every argument has a default.
     * Use {@link Create} to also give it a texture and a height map.
     * @param width size along x, in world units
     * @param height size along y, in world units
     * @param widthSegments number of quads along x (the height map is one texel wider)
     * @param heightSegments number of quads along y
     * @param transform optional transform for the whole terrain (identity if not given)
     */
    constructor(width: number = 20, height: number = 20, widthSegments: number = 50, heightSegments: number = 50,
                transform?: TransformationInterface) {
        super(width, height, widthSegments, heightSegments, transform);
    }

    /**
     * Creates a flat terrain with a texture.
     * @param groundTexture the color texture
     * @param width, height size in world units
     * @param segments number of quads along each side
     */
    static Create(groundTexture: ATexture, width: number = 20, height: number = 20,
                  segments: number = 50): ExampleTerrainModel {
        assert(ExampleTerrainModel.TerrainShaderModel !== undefined,
            "Call `await ExampleTerrainModel.LoadShaderModel()` in PreloadAssets before creating a terrain.");
        const terrain = new ExampleTerrainModel(width, height, segments, segments);
        terrain.init(groundTexture);
        return terrain;
    }

    /**
     * Creates the height map (all zeros) and the material.
     * @param groundTexture the color texture
     */
    init(groundTexture: ATexture) {
        this.diffuseMap = groundTexture;

        /**
         * The height map: one float per vertex, so it is (segments + 1) texels on each side. `CreateSolid` fills it
         * with one value. The filters only matter if something samples between texels; our vertex shader reads
         * texel centers, so NearestFilter just makes that explicit.
         */
        this.heightMap = ADataTextureFloat1D.CreateSolid(this.widthSegments + 1, this.heightSegments + 1, 0);
        this.heightMap.setMinFilter(THREE.NearestFilter);
        this.heightMap.setMagFilter(THREE.NearestFilter);

        this.setMaterial(ExampleTerrainModel.TerrainShaderModel.CreateMaterial(
            groundTexture, this.heightMap, this.texCoordScale));
    }

    /** The height map's size in texels, `[columns, rows]`. */
    get mapSize(): [number, number] {
        return [this.heightMap.width, this.heightMap.height];
    }

    /**
     * Sets every vertex's height to a sinusoid: `amplitude * sin(2π f x) * sin(2π f y)`, a grid of hills and dips.
     * @param amplitude the height of the hills (and depth of the dips), in world units
     * @param frequency how many hills per world unit, along x and along y
     */
    setHeightsFromSinusoid(amplitude: number, frequency: number) {
        const [nx, ny] = this.mapSize;
        for (let j = 0; j < ny; j++) {
            for (let i = 0; i < nx; i++) {
                // The world position of this texel's vertex.
                const [x, y] = TerrainPointForTexel(i, j, this.width, this.height, nx, ny);
                const h = amplitude * Math.sin(2 * Math.PI * frequency * x) * Math.sin(2 * Math.PI * frequency * y);
                this.heightMap.setPixelNN(i, j, h);
            }
        }
        // Without this, the GPU keeps drawing the old heights.
        this.heightMap.setTextureNeedsUpdate();
    }

    /**
     * The terrain height at `xy`, using the **nearest** height-map texel (see the class docs).
     * @param xy a point in the terrain's own coordinates (the same as world coordinates when the terrain has no
     * transform, as in the example scenes)
     */
    getTerrainHeightAtPoint(xy: Vec2): number {
        const [nx, ny] = this.mapSize;
        const [i, j] = NearestTerrainTexel(xy.x, xy.y, this.width, this.height, nx, ny);
        // A one-channel float texture returns the value at a pixel as a number.
        return this.heightMap.getPixelNN(i, j);
    }

    /** True if `xy` is on the terrain (inside its rectangle). */
    containsPoint(xy: Vec2): boolean {
        return Math.abs(xy.x) <= this.width / 2 && Math.abs(xy.y) <= this.height / 2;
    }
}
