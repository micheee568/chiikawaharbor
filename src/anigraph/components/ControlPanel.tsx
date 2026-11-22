import React, {useEffect, useRef, useState} from "react";
import {dequal} from "dequal";
import {v4 as uuidv4} from "uuid";
import {LevaPanel, levaStore, useControls, useCreateStore} from "leva";
import {AAppState} from "../appstate/AAppState";
import {useSnapshot} from "valtio";

/** Leva's store type (leva doesn't export `StoreType` from its root). */
type StoreType = ReturnType<typeof useCreateStore>;

/** What {@link RenewStore} remembers about the last registration at a leva path. */
type RegisteredLeaf = { onChange: unknown; input: unknown };

/** Leva input types that hold no value (leva deletes them when unused, so they never go stale). */
const VALUELESS_INPUT_TYPES = new Set(["BUTTON", "BUTTON_GROUP", "MONITOR"]);

/**
 * Applies AniGraph's re-registration rule to leva's store. Called by {@link RenewStore} between leva's effect
 * cleanup and its re-registration (see the ordering note there).
 *
 * **The rule: a control's value belongs to the target it writes to.** The target is identified by the leva
 * spec's `onChange` function. `AControlSpecGroup` gives every `(group, name)` one stable `onChange` forwarder,
 * so "same group, same name" means "same target" (see `AControlSpecGroup._withStableOnChange`).
 * - **New target** (a different `onChange` than the last registration at this path, e.g. a fresh
 *   per-object group after the user selects another object): the control starts from the new spec's value and settings.
 *   Leva on its own would keep the previous target's value and immediately write it into the new target.
 * - **Same target, re-registered** (e.g. `AAppState.addSliderControl(name, ...)` again with a new range): the
 *   current value, including user edits, is **kept**; the spec's `value` is ignored, as the author guide
 *   promises. New settings are applied and the kept value is re-validated against them, so a shrunk slider range
 *   clamps it. If the kept value is no longer valid at all (e.g. a dropdown option that was removed), the spec's
 *   value is used. To change a value deliberately, call `setControlPanelStateValue`/`syncControlPanelValue`
 *   (before or after re-registering, in the same tick or later).
 * - Paths whose registration is unchanged (same `onChange`, same normalized input) are left alone.
 *
 * Leva's own `getDataFromSchema` does the flattening and normalization, so paths, values (e.g. colors), and
 * settings match exactly what leva registers. Settings are written before the value because leva validates a
 * value against the input's *current* settings (a widened slider range or new select options would otherwise
 * reject or clamp it). A reset only happens when the registration differs from the last one at that path, so
 * leva's own deep compare also sees a change and re-registers in the same commit; the reset never reaches a
 * still-subscribed `onChange`.
 *
 * Skipped: valueless inputs (buttons, monitors), paths new to the store (leva adds them with their value
 * anyway), and paths whose input type changed (leva warns and keeps the old input; nothing to reset).
 *
 * Raw-value leaves (e.g. `{Speed: 3}`) have no `onChange`, hence no target: their stored value is kept.
 *
 * Known gap: a stable `onChange` that looks up its target when called (e.g. "write to the current selection")
 * counts as the same target, so the previous target's value is kept and written into the new one. Build a new
 * `AControlSpecGroup` per target instead. (Inside a group, a fresh `onChange` doesn't help: the group's stable
 * forwarder hides it. It only matters for raw specs registered outside any group.)
 *
 * Consequence: `addControlSpecGroup(name, dict)` wraps the dict in a new group on every call, so re-adding a
 * dict folder resets its controls to the dict's values.
 *
 * @param store the leva store `RenewStore` registers into
 * @param controlSpecs the schema about to be registered
 * @param lastRegistered per-path memory, updated in place; never pruned
 */
export function resetChangedPaths(store: StoreType, controlSpecs: {[name: string]: any},
                                  lastRegistered: Map<string, RegisteredLeaf>): void {
    const [data, mappedPaths] = store.getDataFromSchema(controlSpecs);
    const onChangeByPath = new Map<string, unknown>();
    for (const key in mappedPaths) {
        onChangeByPath.set(mappedPaths[key].path, mappedPaths[key].onChange);
    }
    for (const path in data) {
        const input: any = data[path];
        const onChange = onChangeByPath.get(path);
        const previous = lastRegistered.get(path);
        lastRegistered.set(path, {onChange, input});

        if (VALUELESS_INPUT_TYPES.has(input.type)) continue;
        const existing = store.getInput(path);
        if (existing === undefined || existing.type !== input.type) continue;

        const sameTarget = previous !== undefined && previous.onChange === onChange;
        if (sameTarget && dequal(previous!.input, input)) continue;

        try {
            if (input.settings !== undefined) {
                store.setSettingsAtPath(path, input.settings);
            }
        } catch (e) {
            console.warn(`ControlPanel: could not apply new settings to control "${path}"`, e);
            continue;
        }
        if (sameTarget) {
            // Keep the current value; re-validating it against the new settings clamps it into a new range.
            try {
                store.setValueAtPath(path, store.get(path), false);
                continue;
            } catch (e) {
                // No longer valid under the new settings (e.g. a removed option): fall through to the spec's value.
            }
        }
        try {
            store.setValueAtPath(path, input.value, false);
        } catch (e) {
            console.warn(`ControlPanel: could not reset control "${path}" to its new value`, e);
        }
    }
}

/**
 * Props for {@link RenewStore}.
 * @internal
 */
export type RenewStoreProps = {
    controlSpecs: {[name: string]: any};
    setStore: (store: StoreType) => void;
};

/**
 * Creates a leva store, hands it to the parent through `setStore`, and registers `controlSpecs` in it. Renders
 * nothing itself. Exported for tests only; apps use {@link ControlPanel}.
 * @internal
 */
export function RenewStore({ controlSpecs, setStore }: RenewStoreProps) {
    const store = useCreateStore();
    useEffect(() => {
        setStore(store);
    }, [setStore, store]);

    /**
     * The last registration seen at each leva path: its `onChange` and leva's normalized input (value, settings,
     * label, ...). Never pruned, so a path that leaves the schema and comes back later (e.g. a per-selection folder:
     * object A -> an object of another type -> object B) is still compared against what leva's store holds for it.
     */
    const lastRegistered = useRef(new Map<string, RegisteredLeaf>());

    // !!! Must stay declared BEFORE useControls below. !!!
    // Leva keeps a stored value per path for the store's lifetime and, when a path is re-registered, keeps that
    // old value, ignores the new spec's `value`, and calls the new `onChange` with the old value (`initial: true`).
    // This effect applies AniGraph's rule instead (a control's value belongs to its target): see
    // `resetChangedPaths`.
    // Ordering: in one commit React runs every passive-effect cleanup (leva's: unsubscribe the old `onChange`s,
    // dispose paths) before any passive-effect setup, and runs setups in declaration order. So this runs after the
    // old `onChange`s are gone (the previous object is never written to) and before leva re-registers and calls
    // the new `onChange` with whatever the store now holds. A useLayoutEffect, or pushing values before React
    // re-renders, would route the new value through the OLD `onChange`.
    useEffect(() => {
        resetChangedPaths(store, controlSpecs, lastRegistered.current);
    }, [store, controlSpecs]);

    // Explicit deps ([controlSpecs], deep-compared by leva) instead of the 2-arg form: without
    // a deps array, leva never notices that controlSpecs changed content on later renders, so
    // schema edits made after startup (e.g. a slider's range being widened) would never reach
    // the store, since this component is not remounted.
    useControls(controlSpecs, { store }, [controlSpecs]);
    return <></>;
}

/**
 * Props for {@link ControlPanel}.
 * @internal
 */
export type ControlPanelProps = {
    appState:AAppState;
}


/**
 * React component that shows the app's control panel (a leva panel) built from `appState.GUIControlSpecs`. It
 * re-renders whenever the app state signals a control panel update, keeping each control's current value. Add
 * controls to the app state in `initAppState`.
 */
export function ControlPanel(props:ControlPanelProps) {
    // let standardControls = AAppState.GetAppState().getControlPanelStandardSpec();
    const [store, setStore] = useState(levaStore);
    const state = useSnapshot(props.appState.stateValues);
    // const selectionModelState = useSnapshot(appState.selectionModel.state);

    // Reading (without using) _guiKey is what makes this component re-render on every
    // updateControlPanel() call -- useSnapshot only subscribes to stateValues properties
    // actually accessed during render. Deliberately NOT passed to RenewStore as a `key`:
    // changing a key remounts the component, which recreates leva's store from scratch
    // (useCreateStore() is memoized per instance) and discards every control's live value.
    // A plain re-render is sufficient -- RenewStore's own useControls call picks up schema
    // changes via its explicit deps array (see RenewStore) without needing to be torn down.
    void state[AAppState._GUI_KEY_INDEX];

    // Registering this listener in the render body (as opposed to a useEffect) would add a
    // brand-new, never-removed listener on every re-render, compounding into ever more
    // duplicate re-renders each time _guiKey is bumped. Register (and clean up) it once instead.
    useEffect(() => {
        const listener = props.appState.addControlPanelListener(() => {
            props.appState._guiKey = uuidv4();
        });
        return () => listener.deactivate();
    }, [props.appState]);

    // Keep AAppState pointed at whichever store is actually backing the panel right now,
    // so AAppState.updateControlPanelValue(name) has something live to push a value into. `store`
    // starts as the placeholder `levaStore` and is swapped for RenewStore's own store
    // shortly after mount (see RenewStore's setStore effect above).
    useEffect(() => {
        props.appState._setControlPanelStore(store);
    }, [store, props.appState]);

    return (
        <>
            {/* A boolean `collapsed` only sets leva's starting state; the user can still expand the panel. */}
            <LevaPanel store={store} collapsed={props.appState.controlPanelStartsCollapsed} />
            <RenewStore
                controlSpecs={props.appState.GUIControlSpecs}
                setStore={setStore}
            />
        </>
    );
}

//
// export function ControlPanel(props:ControlPanelProps){
//
//     let standardControls = AAppState.GetAppState().getControlPanelStandardSpec();
//     const [store, setStore] = useState(levaStore);
//     const state = useSnapshot(appState.state);
//
//     const [state, setState] = useState(uuidv4());
//     appState.addControlPanelListener(()=>{
//         // setState(uuidv4());
//         setState(`${Object.keys(appState.GUIControlSpecs)}`);
//     })
//     useControls(props.appState.GUIControlSpecs);
//     return(
//         <>
//             <LevaPanel store={store} />
//             <RenewStore
//                 key={state._guiKey}
//                 controlSpecs={{
//                     ...standardControls,
//                     ModelGUI: folder({
//                         ...appState.selectionModel.getModelGUIControlSpecs(),
//                     }),
//                 }}
//                 setStore={setStore}
//             />
//         </>
//     )
// }
