import {TerrainAndPlayerSceneModel} from "./TerrainAndPlayerSceneModel";
import {TerrainAndPlayerSceneController} from "./TerrainAndPlayerSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const TerrainAndPlayer = {
    SceneModelClass: TerrainAndPlayerSceneModel,
    SceneControllerClass: TerrainAndPlayerSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Terrain and Player",
        summary: "A grid of grassy hills and dips shaped by a sinusoid, a player you steer (the green box; its \"hat\" points forward) and five bots standing on the terrain.",
        features: [
            "A height map: a float data texture written on the CPU (`setPixelNN`, then `setTextureNeedsUpdate`) and read by the vertex shader to raise the surface",
            "Heights from a formula: `amplitude * sin(2π f x) * sin(2π f y)`, rewritten whenever a slider changes",
            "Keeping characters on the ground with a nearest-neighbor height lookup: watch the player step up and down between vertices",
            "Held-key movement and a camera that stays at a fixed spot behind the player (the shared Walk mode)",
        ],
        controls: [
            "W/S (or ↑/↓) walk, A/D (or ←/→) turn; the mouse wheel moves the camera closer or farther",
            "Amplitude and Frequency reshape the terrain",
            "Pick Debug in the InteractionMode menu to fly the camera instead",
        ],
    },
};
export default TerrainAndPlayer;
