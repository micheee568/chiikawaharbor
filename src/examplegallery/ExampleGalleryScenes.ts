import type {GalleryConfig, GallerySceneEntry, GallerySectionInfo} from "./GalleryTypes";

/**
 * The example gallery's sections, in display order. The example scenes all live in one folder
 * (`src/Scenes/FinalProjectExampleScenes`), so each entry below names its section with the `section` field.
 */
export const EXAMPLE_GALLERY_SECTIONS: Record<string, GallerySectionInfo> = {
    "getting-started": {
        title: "Getting Started",
        description: "Start here: the template to copy, then the pieces every scene is built from.",
    },
    "rendering": {
        title: "Rendering",
        description: "Shaders, terrain, particles and other ways to draw things.",
    },
    "multipass": {
        title: "Multi-pass and Multiple Views",
        description: "Render targets, render passes, post-processing, and showing one scene from several cameras or in several windows.",
    },
    "interaction": {
        title: "Interaction and Animation",
        description: "Input, interaction modes, and things that move.",
    },
    "my-project": {
        title: "My Project",
        description: "Your own scenes, if you add them to the gallery (see the gallery's README).",
    },
};

/**
 * The scenes in the example gallery, in display order within each section. To add a scene (for example your own
 * project, to make a hostable build of it with `npm run build-examplegallery`), add an entry here: a unique URL-safe
 * `id`, a title and description for its card, its folder under `src/Scenes` (`dir`, also where its `thumbnail.png`
 * goes), a `section`, and a `load` with a literal `import("../Scenes/...")` of its folder.
 */
export const EXAMPLE_GALLERY_SCENES: GallerySceneEntry[] = [
    // Getting Started
    {
        id: "starter",
        title: "Starter",
        description: "The blank project to copy: a scene model and controller, one custom node with its own controls, a light, a skybox and the Debug camera.",
        dir: "FinalProjectExampleScenes/Starter",
        section: "getting-started",
        load: () => import("../Scenes/FinalProjectExampleScenes/Starter"),
    },
    {
        id: "nodes-and-models",
        title: "Nodes and Models",
        description: "Custom node classes and their views, a hierarchy, loaded 3D models (.obj, .glb, .ply), PRSA vs. matrix transforms, and adding nodes by clicking.",
        dir: "FinalProjectExampleScenes/NodesAndModels",
        section: "getting-started",
        load: () => import("../Scenes/FinalProjectExampleScenes/NodesAndModels"),
    },

    // Rendering
    {
        id: "shaders-and-materials",
        title: "Shaders and Materials",
        description: "A custom shader, its shader model and materials, uniforms tied to controls, textures, vertex colors and point lights.",
        dir: "FinalProjectExampleScenes/ShadersAndMaterials",
        section: "rendering",
        load: () => import("../Scenes/FinalProjectExampleScenes/ShadersAndMaterials"),
    },
    {
        id: "terrain-and-player",
        title: "Terrain and Player",
        description: "A height-map terrain shaped by a sinusoid, with amplitude and frequency sliders, and a player that walks on it with a camera that follows.",
        dir: "FinalProjectExampleScenes/TerrainAndPlayer",
        section: "rendering",
        load: () => import("../Scenes/FinalProjectExampleScenes/TerrainAndPlayer"),
    },
    {
        id: "particles",
        title: "Particles",
        description: "An instanced stream of particles that travel in a line, change color and fade, then start over; and spheres orbiting a moving node.",
        dir: "FinalProjectExampleScenes/Particles",
        section: "rendering",
        load: () => import("../Scenes/FinalProjectExampleScenes/Particles"),
    },

    {
        id: "transparency",
        title: "Transparency",
        description: "Overlapping see-through panels with controls for blending, depth test, depth write, sorting and render order.",
        dir: "FinalProjectExampleScenes/Transparency",
        section: "rendering",
        load: () => import("../Scenes/FinalProjectExampleScenes/Transparency"),
    },
    {
        id: "triangulation",
        title: "Triangulation",
        description: "A square filled with 100 random points, triangulated with the cdt2d npm package (the square's sides as constraint edges) and drawn as a wireframe.",
        dir: "FinalProjectExampleScenes/Triangulation",
        section: "rendering",
        load: () => import("../Scenes/FinalProjectExampleScenes/Triangulation"),
    },

    // Multi-pass and Multiple Views
    {
        id: "render-to-texture",
        title: "Render to Texture",
        description: "A second camera draws the scene into a texture, shown live on a screen in the scene; hide, beforeRender, depth textures and the render-target debug view.",
        dir: "FinalProjectExampleScenes/RenderToTexture",
        section: "multipass",
        load: () => import("../Scenes/FinalProjectExampleScenes/RenderToTexture"),
    },
    {
        id: "post-processing",
        title: "Post-processing",
        description: "The scene drawn into a texture, then redrawn through a sine-warp shader with full-screen passes and a ping-pong target.",
        dir: "FinalProjectExampleScenes/PostProcessing",
        section: "multipass",
        load: () => import("../Scenes/FinalProjectExampleScenes/PostProcessing"),
    },
    {
        id: "two-views",
        title: "Two Views",
        description: "One scene drawn side by side by two cameras, through two scene views with different view classes; viewports, viewFilter and setMainRenderPass.",
        dir: "FinalProjectExampleScenes/TwoViews",
        section: "multipass",
        load: () => import("../Scenes/FinalProjectExampleScenes/TwoViews"),
    },
    {
        id: "hud-and-text",
        title: "HUD and Text",
        description: "A pixel-overlay HUD drawn over the scene (a timer, a click counter, a crosshair) and text labels that follow moving objects on screen.",
        dir: "FinalProjectExampleScenes/HUDAndText",
        section: "multipass",
        load: () => import("../Scenes/FinalProjectExampleScenes/HUDAndText"),
    },
    {
        id: "multi-window",
        title: "Multiple Windows",
        description: "Two render windows on one scene model: walk the player in one, and a map that follows it in the other; per-window cameras, graphs and view specs.",
        dir: "FinalProjectExampleScenes/MultiWindow",
        section: "multipass",
        load: () => import("../Scenes/FinalProjectExampleScenes/MultiWindow"),
    },

    // Interaction and Animation
    {
        id: "interaction-modes",
        title: "Interaction Modes",
        description: "Four interaction modes made three ways: place with a cursor, drag with picking, walk with held keys, look with pointer lock.",
        dir: "FinalProjectExampleScenes/InteractionModes",
        section: "interaction",
        load: () => import("../Scenes/FinalProjectExampleScenes/InteractionModes"),
    },
    {
        id: "timed-actions-and-sound",
        title: "Timed Actions and Sound",
        description: "Click a bot to spin it, press N to slide the row: node and scene timed actions, easing curves, handles, and sounds.",
        dir: "FinalProjectExampleScenes/TimedActionsAndSound",
        section: "interaction",
        load: () => import("../Scenes/FinalProjectExampleScenes/TimedActionsAndSound"),
    },
    {
        id: "save-and-load",
        title: "Save and Load",
        description: "A tiny level editor: place bots and walls by clicking, save the level to a JSON file or the browser, and load it back.",
        dir: "FinalProjectExampleScenes/SaveAndLoad",
        section: "interaction",
        load: () => import("../Scenes/FinalProjectExampleScenes/SaveAndLoad"),
    },
];

/** The example gallery: its title, scenes and sections, for `loadGalleryApp`. */
export const EXAMPLE_GALLERY_CONFIG: GalleryConfig = {
    title: "AniGraph Final Project Examples",
    intro: "Each example shows a few engine features in a small, commented scene. Open one to run it; its code and README are in src/Scenes/FinalProjectExampleScenes.",
    scenes: EXAMPLE_GALLERY_SCENES,
    sections: EXAMPLE_GALLERY_SECTIONS,
};
