import {TransparencySceneModel} from "./TransparencySceneModel";
import {TransparencySceneController} from "./TransparencySceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const Transparency = {
    SceneModelClass: TransparencySceneModel,
    SceneControllerClass: TransparencySceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Transparency",
        summary: "Three overlapping see-through panels (red in front, then green, then blue) in front of a bot. The controls change how they are blended and drawn, so you can see what goes wrong and why.",
        details: [
            {
                heading: "How three.js draws transparent things",
                paragraphs: [
                    "Opaque first. three.js splits the scene into opaque objects (`material.transparent = false`) and transparent ones (`true`), and draws all the opaque ones first, then the transparent ones. AniGraph's shader materials are opaque unless their shader model is made transparent (`supportsTransparency = true`, as the engine's `rgba` shader used for the panels is). Only mark see-through things transparent.",
                    "Depth test and depth write. The depth buffer stores, for each pixel, the depth of the nearest surface drawn there so far. With depth test on (`depthTest`), a new pixel is only drawn if it is nearer than that. With depth write on (`depthWrite`), drawing a pixel also records its depth, so anything drawn later behind it is skipped. For opaque objects both are on, and the order they are drawn in doesn't matter: the depth buffer keeps the nearest one.",
                    "Order matters for transparent objects. A see-through pixel is blended with whatever is already in the picture, so whatever is behind it must be drawn first. If a transparent object also writes depth, things drawn after it and behind it are skipped: they disappear behind it instead of showing through.",
                    "Sorting. With the renderer's `sortObjects` on, three.js sorts transparent objects from farthest to nearest each frame, by each object's center (after `renderOrder`, which wins if set). With it off (AniGraph's default for 3D scenes), they draw in the order they were added. Sorting by center works for small, separate objects, and fails for large ones and for objects that intersect.",
                ],
            },
            {
                heading: "The best settings for this scene",
                paragraphs: [
                    "Normal blending, DepthTest on, DepthWrite off, SortObjects on, RenderOrder \"All 0\" (the UseBestSettings button sets these). The ground and the bot are opaque, so they are drawn first and fill the depth buffer. The panels are then drawn from back to front, so each blends over the ones behind it. Depth test keeps the parts of the panels that are behind the bot hidden. Depth write is off so that if the sort is ever wrong (say the camera is somewhere where the centers' order doesn't match what overlaps), a panel can't hide the ones behind it, and the result is at worst slightly wrong colors instead of missing panels.",
                ],
            },
        ],
        features: [
            "Vertex colors with alpha, drawn with a transparent material",
            "Blending modes: normal, additive, subtractive, multiply",
            "Depth test and depth write, and why transparent things usually don't write depth",
            "Draw order: the order nodes were added, the renderer's `sortObjects`, and a node's `renderOrder`",
        ],
        controls: [
            "UseBestSettings: the settings described above",
            "Alpha: the panels' opacity",
            "BlendMode, DepthWrite, DepthTest, SortObjects and RenderOrder in the control panel",
            "Try DepthWrite on with SortObjects off: the blue panel disappears behind the red one",
            "Drag to orbit (look from behind, too), scroll to zoom, W/A/S/D/R/F to fly",
        ],
    },
};
export default Transparency;
