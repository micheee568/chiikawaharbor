import {AInteractionEvent} from "../../../anigraph";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {
    ExampleBotModel,
    ExampleBotView,
    ExamplePlayerModel,
    ExamplePlayerView,
    ExampleTerrainModel,
    ExampleTerrainView,
    GroundPointAtCursor,
} from "../common";
import {InteractionModesSceneModel} from "./InteractionModesSceneModel";
import {CursorMarkerModel, CursorMarkerView} from "./nodes";
import {DragMode, LookMode, SceneWalkMode} from "./modes";

/** Mode names, and the number key for each. */
export const Modes = {Place: "Place", Drag: DragMode.MODE_NAME, Walk: SceneWalkMode.MODE_NAME, Look: LookMode.MODE_NAME};
const MODE_KEYS: { [key: string]: string } = {"1": Modes.Place, "2": Modes.Drag, "3": Modes.Walk, "4": Modes.Look};

/**
 * # Interaction modes: the scene controller
 *
 * An **interaction mode** is a set of input callbacks (mouse, keys, wheel) that is active at one time. Only the
 * current mode receives input. Switch with the number keys **1-4** (Place, Drag, Walk, Look) or with the
 * InteractionMode menu in the control panel, which also has the built-in **Debug** camera mode.
 *
 * The modes show different ways to make one:
 * - **Place** is built here from an object of callbacks with `createNewInteractionMode` ({@link createPlaceMode}).
 * - **Drag** and **Look** are subclasses (`./modes`); Look uses pointer lock.
 * - **Walk** is the shared mode from `../common`, subclassed only to add the number keys.
 */
export class InteractionModesSceneController extends ASceneController3D {
    get model(): InteractionModesSceneModel {
        return this._model as InteractionModesSceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExamplePlayerModel, ExamplePlayerView);
        this.addModelViewSpec(ExampleBotModel, ExampleBotView);
        this.addModelViewSpec(CursorMarkerModel, CursorMarkerView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();
    }

    /** `super.initInteractions()` adds Debug; then define the four example modes and start in Place. */
    initInteractions(): void {
        super.initInteractions();
        this.createPlaceMode();
        this.defineInteractionMode(Modes.Drag, new DragMode(this));
        this.defineInteractionMode(Modes.Walk, new SceneWalkMode(this));
        this.defineInteractionMode(Modes.Look, new LookMode(this));
        this.setCurrentInteractionMode(Modes.Place);
    }

    /** Switches modes if `event` is one of the number keys 1-4. Every example mode calls this from `onKeyDown`. */
    handleModeKey(event: AInteractionEvent): boolean {
        const name = MODE_KEYS[event.key ?? ""];
        if (!name) return false;
        this.setCurrentInteractionMode(name);
        return true;
    }

    /** The ground point under the cursor (z = 0), or undefined. */
    groundPointAtCursor(event: AInteractionEvent) {
        return GroundPointAtCursor(this.model.camera.PV, event.ndcCursor, 0);
    }

    /**
     * **Place mode**, made from an object of callbacks. Any callback you leave out does nothing.
     * - Move the mouse: a ring follows the cursor on the ground (`onMouseMove`); it hides when the cursor leaves the
     *   canvas (`onPointerLeave`) or the mode ends (`beforeDeactivate`).
     * - Click: place a bot at the ring (`onClick`). A press that turns into a drag is not a click.
     */
    createPlaceMode(): void {
        const model = this.model;
        this.createNewInteractionMode(Modes.Place, {
            onMouseMove: (event: AInteractionEvent) => model.setCursorPoint(this.groundPointAtCursor(event)),
            onPointerLeave: () => model.setCursorPoint(undefined),
            onClick: (event: AInteractionEvent) => model.placeBotAt(this.groundPointAtCursor(event)),
            onKeyDown: (event: AInteractionEvent) => {
                this.handleModeKey(event);
            },
            beforeDeactivate: () => model.setCursorPoint(undefined),
        });
    }
}
