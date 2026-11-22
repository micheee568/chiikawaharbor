/**
 * @file Helper functions that connect the starter controllers ({@link ABasicSceneController} for Three.js,
 * {@link ATwoJSAppSceneController} for Two.js) to the control panel's "InteractionMode" dropdown.
 *
 * Interaction modes are global and named in the app state (see `AppState.setActiveInteractionMode`), and the app state
 * owns the single dropdown, whose options are the union of every window's selectable mode names. These helpers just
 * forward to it. They live here, rather than in `ASceneController`, so that only scenes built on the starter
 * controllers get a dropdown, as before.
 */
import {GetAppState, INTERACTION_MODE_APP_STATE_KEY} from "../../appstate";
import type {ASceneController} from "../../scene/ASceneController";

/** The app-state key of the control panel's interaction-mode dropdown (defined by the app state). */
export {INTERACTION_MODE_APP_STATE_KEY};

/** A controller that can switch interaction modes without going through the app state. */
export interface HasSilentSetCurrentInteractionMode {
    _silentSetCurrentInteractionMode(name?: string): void;
}

/** Returns the names of `controller`'s own interaction modes whose `isGUISelectable` is true. */
export function getGUISelectableInteractionModeNames(controller: ASceneController): string[] {
    const rval: string[] = [];
    for (const name in controller.interactionModes) {
        if (controller.interactionModes[name].isGUISelectable) {
            rval.push(name);
        }
    }
    return rval;
}

/**
 * Shows or refreshes the control panel's interaction-mode dropdown: the app state's single dropdown, listing every
 * window's selectable mode names and showing the active one (see `AppState.updateInteractionModeControl`). Call this
 * after any change to the set of modes. `controller` is the controller whose modes changed.
 */
export function updateInteractionModeControlPanelOptions(controller: ASceneController): void {
    GetAppState().updateInteractionModeControl();
}

/**
 * Makes choosing a mode in the dropdown switch the app's interaction mode in every window
 * (`AppState.wireInteractionModeControl`, installed once however many controllers call this). Call it from
 * `_beforeInitScene`.
 */
export function wireInteractionModeAppState(controller: ASceneController & HasSilentSetCurrentInteractionMode): void {
    GetAppState().wireInteractionModeControl();
}

/**
 * Removes the interaction mode named `name` from `controller` (with `clearInteractionMode`, which also unregisters the
 * name from the app state) and updates the dropdown.
 */
export function deleteInteractionModeAndSyncControlPanel(controller: ASceneController, name: string): void {
    controller.clearInteractionMode(name);
    updateInteractionModeControlPanelOptions(controller);
}
