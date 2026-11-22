/**
 * @file Types for the `AppClasses` contract that a scene's `index.ts` default-exports and `MainApp.tsx` imports.
 * Type-only, so importing it never loads the scene or rendering modules.
 */
import type {ClassInterface} from "../basictypes";
import type {ASceneController} from "../scene/ASceneController";
import type {ASceneModel} from "../scene/ASceneModel";

/**
 * How a render window's card is laid out in `MultiWindowLayout`. `colSpan` is the number of bootstrap columns (of 12)
 * the window's card takes on wide screens (default: an equal share). `aspect` is the canvas's width/height ratio
 * (default 1). The canvas needs a definite height, because the render window reads its container's
 * `clientWidth/clientHeight`. `order` places the card among the others (the CSS `order` of its column; lower comes
 * first, and wrapping follows it); the default is the window's index in `RenderWindows`. Reordering never remounts a
 * window's canvas.
 *
 * A spec's `layout` is the window's starting layout. Change it while the app runs with
 * `AppState.setRenderWindowLayout(name, layout)`; `MultiWindowLayout` re-renders, and every window re-measures its
 * canvas once the new layout has been painted.
 */
export interface RenderWindowLayout {
    colSpan?: number;
    aspect?: number;
    order?: number;
}

/** The fields of a {@link RenderWindowLayout}, for comparing layouts field by field. */
export const RENDER_WINDOW_LAYOUT_FIELDS: (keyof RenderWindowLayout)[] = ["colSpan", "aspect", "order"];

/**
 * Describes one render window of a multi-window app (see {@link AppClassesSpec.RenderWindows}). `MainApp.tsx` creates
 * each one with `AppState.addRenderWindow(name, SceneControllerClass)` and lays them out with `MultiWindowLayout`.
 */
export interface RenderWindowSpec {
    /**
     * The window's name in `AppState.renderWindows` (and its controller's `windowName`). The first entry is the main
     * window and must be named `AppStateEnums.MAIN_RENDER_WINDOW`.
     */
    name: string;
    /**
     * The scene controller class for this window. Its static `contextType` picks the backend (Two.js or Three.js), so
     * one app can mix backends; every window's controller shows the same scene model.
     */
    SceneControllerClass: ClassInterface<ASceneController>;
    /** Text for the window's card header. Defaults to the window's name. */
    title?: string;
    /**
     * The window's starting layout (see {@link RenderWindowLayout}). `MainApp.tsx` stores it in the app state when it
     * creates the window; change it at runtime with `AppState.setRenderWindowLayout`.
     */
    layout?: RenderWindowLayout;
}

/**
 * A short description of a scene, shown on the page above its render window (not in full-window mode). Set it as
 * `Description` in the scene's `index.ts`. Text may mark code with backticks, as in Markdown: `` `addNode` ``.
 */
/** A titled section of a scene's description: a heading and one or more paragraphs. */
export interface SceneDescriptionSection {
    /** The section's heading. */
    heading: string;
    /** Its paragraphs, in order. Backticks mark inline code. */
    paragraphs: string[];
}

export interface SceneDescriptionSpec {
    /** A heading. If omitted, no heading is drawn. */
    title?: string;
    /** One or two sentences: what the scene is and what you see. */
    summary: string;
    /**
     * Longer explanations, shown after the summary and before the lists: for background a reader needs before trying
     * the scene. Keep most scenes to the summary and lists.
     */
    details?: SceneDescriptionSection[];
    /** What the scene demonstrates, one item per entry. */
    features?: string[];
    /** How to interact with it (keys, mouse, controls), one item per entry. */
    controls?: string[];
}

/**
 * What a scene's `index.ts` default-exports. A single-window scene gives `SceneControllerClass`. A multi-window scene
 * gives `RenderWindows`; it should also set `SceneControllerClass` to the first window's controller, so code that
 * only knows about one controller still finds one.
 */
export interface AppClassesSpec {
    SceneModelClass: ClassInterface<ASceneModel>;
    SceneControllerClass?: ClassInterface<ASceneController>;
    ComponentClass?: any;
    /** Start with the canvas filling the browser window (single-window scenes only). */
    StartInFullWindow?: boolean;
    /**
     * The canvas's width/height ratio when the canvas doesn't fill the window (single-window scenes only; default 1,
     * a square canvas). For example `16/10`.
     */
    CanvasAspect?: number;
    /** The app's render windows, main window first. If absent, `MainApp` makes one window from `SceneControllerClass`. */
    RenderWindows?: RenderWindowSpec[];
    /** A description shown above the render window when the canvas doesn't fill the browser window. */
    Description?: SceneDescriptionSpec;
}
