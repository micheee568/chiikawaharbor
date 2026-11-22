import {ParticlesSceneModel} from "./ParticlesSceneModel";
import {ParticlesSceneController} from "./ParticlesSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const Particles = {
    SceneModelClass: ParticlesSceneModel,
    SceneControllerClass: ParticlesSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Particles",
        summary: "A line of glowing dots: they start one at a time on the left, travel right while changing color and fading out, then start over. Behind them, a bot walks a circle with a ring of spheres orbiting it.",
        features: [
            "An instanced particle system: one quad drawn once per particle in a single draw call, with per-particle transforms, colors and opacity",
            "Particles on a fixed schedule: each one's position, color and opacity computed from the time, then reused when it starts over",
            "A transparent material that doesn't write depth, so fading particles blend with what's behind them",
            "A particle system attached to a moving node as a child",
        ],
        controls: [
            "Speed, Lifetime, Size, StartColor and EndColor in the control panel",
            "UseTexture switches between soft round dots and plain squares",
            "Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly; orbit to the side to see the quads turn edge-on",
        ],
    },
};
export default Particles;
