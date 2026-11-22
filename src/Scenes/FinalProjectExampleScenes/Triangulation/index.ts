import {TriangulationSceneModel} from "./TriangulationSceneModel";
import {TriangulationSceneController} from "./TriangulationSceneController";

/** The scene's classes. `MainApp.tsx` imports this as `AppClasses`. */
const Triangulation = {
    SceneModelClass: TriangulationSceneModel,
    SceneControllerClass: TriangulationSceneController,
    ComponentClass: undefined,
    /** Shown above the render window (not in full-window mode). */
    Description: {
        title: "Triangulation",
        summary: "A square on the ground with 100 random points inside it, split into triangles by the cdt2d package (a constrained Delaunay triangulation) and drawn as a wireframe.",
        features: [
            "Using an npm package (`cdt2d`) from a scene, and giving it TypeScript types (`src/decs.d.ts`)",
            "A constrained Delaunay triangulation: the square's corners and the random points, with the square's sides as constraint edges",
            "Turning 2D triangles into a 3D mesh on the xy plane (`TriangulatedSquareModel`)",
            "A wireframe material: the `rgba` shader with `material.wireframe = true`",
            "The built-in Debug camera mode",
        ],
        controls: [
            "Drag to orbit the camera; scroll to zoom; W/A/S/D and R/F to fly; Shift+P prints the camera pose",
            "Resample in the control panel picks 100 new points",
        ],
    },
};
export default Triangulation;
