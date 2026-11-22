import {AAppState} from "../appstate/AAppState";
import type {
    ACallbackSwitch,
    ASceneController,
    ASceneModel,
    ClassInterface,
} from "../index";
import {SetAppState, CheckAAppState} from "../appstate/AAppState";
import {AGLRenderWindow} from "../rendering/context/AGLRenderWindow";
import {ARenderWindow} from "../rendering/context/ARenderWindow";
import {ATwoJSRenderWindow} from "../rendering/context/ATwoJSRenderWindow";
import {AHandlesEvents} from "../base/aobject/AHandlesEvents";
import {BasicInteractionModes} from "../interaction/AInteractionMode";
import type {RenderWindowLayout} from "./RenderWindowSpec";
import {RENDER_WINDOW_LAYOUT_FIELDS} from "./RenderWindowSpec";

/** The app-state key of the control panel's single interaction-mode dropdown (see `AppState.updateInteractionModeControl`). */
export const INTERACTION_MODE_APP_STATE_KEY = "InteractionMode";

/**
 * Names of the standard render windows. `MAIN_RENDER_WINDOW` must equal `ASceneController.MAIN_WINDOW_NAME`, the
 * default `windowName` of a controller.
 */
export enum AppStateEnums{
    MAIN_RENDER_WINDOW="mainWindow",
    SECOND_RENDER_WINDOW="secondWindow"
}

/**
 * The concrete app state the app creates (via {@link CreateAppState}) and the type {@link GetAppState} returns.
 * Adds to `AAppState` a reference to the scene model, the app's render windows (each with its own
 * {@link ASceneController}), and hooks for injecting custom React content into the GUI panel.
 *
 * Control-panel methods (`addSliderControl`, `addStateValueListener`, ...) are inherited from `AAppState`;
 * register controls in your scene model's {@link ASceneModel.initAppState}.
 */
export class AppState extends AAppState{
    /** The app's scene model, shared by every render window's scene controller. */
    sceneModel:ASceneModel;
    /** Render windows by name; the main one is under `"mainWindow"` (see `mainRenderWindow`). */
    renderWindows:{[name:string]:ARenderWindow}={};
    constructor(sceneModel:ASceneModel) {
        super();
        this.sceneModel = sceneModel;
    }


    _getReactGUIContent!:(props:{appState:AppState})=>any;
    _getReactGUIBottomContent!:(props:{appState:AppState})=>any;

    /** Returns the custom React GUI content set with `setReactGUIContentFunction`, or `undefined` if none was set. */
    getReactGUIContent(){
        if(this._getReactGUIContent !== undefined){
            return this._getReactGUIContent({appState: this});
        }else{
            return undefined;
        }
    }

    /** Returns the custom React content for the bottom GUI area, set with `setReactGUIBottomContentFunction`, or `undefined`. */
    getReactGUIBottomContent(){
        if(this._getReactGUIBottomContent !== undefined){
            return this._getReactGUIBottomContent({appState: this});
        }else{
            return undefined;
        }
    }

    /** Sets a function `({appState}) => JSX` that renders custom React content in the GUI panel. */
    setReactGUIContentFunction(func:(props:{appState:any})=>any){
        this._getReactGUIContent=func;
    }

    /** Sets a function `({appState}) => JSX` that renders custom React content in the bottom GUI area. */
    setReactGUIBottomContentFunction(func:(props:{appState:any})=>any){
        this._getReactGUIBottomContent=func;
    }

    /** The main render window, or `undefined` before `createMainRenderWindow`/`createMainTwoRenderWindow` is called. */
    get mainRenderWindow(){
        return this.renderWindows[AppStateEnums.MAIN_RENDER_WINDOW];
    }
    /** Returns the render window registered under `key`, or `undefined`. */
    getRenderWindow(key:string){
        return this.renderWindows[key];
    }

    //##################//--Render window layouts--\\##################

    /** The event `setRenderWindowLayout` signals, with the window's name and its new layout. */
    static RENDER_WINDOW_LAYOUT_EVENT = "RENDER_WINDOW_LAYOUT_CHANGED";

    /** Each render window's current layout, by window name (see {@link RenderWindowLayout}). */
    protected _renderWindowLayouts:{[name:string]:RenderWindowLayout}={};

    /**
     * The current layout of the render window named `name` (its card's column span and its canvas's aspect ratio), or
     * `undefined` if none has been set. `MainApp.tsx` sets each window's starting layout from its `RenderWindowSpec`.
     */
    getRenderWindowLayout(name:string):RenderWindowLayout|undefined{
        return this._renderWindowLayouts[name];
    }

    /**
     * Changes the layout of the render window named `name` while the app runs. The fields given replace the current
     * ones; fields left out keep their current values. If anything changed, listeners added with
     * {@link addRenderWindowLayoutListener} are called with `(name, newLayout)`; `MultiWindowLayout` is one of them, and
     * it re-renders the window's card and then makes every window re-measure its canvas (which resizes its camera).
     *
     * Only multi-window apps (scenes with `RenderWindows`) lay windows out from these values.
     * @param name the window's name (its `RenderWindowSpec.name`)
     * @param layout the fields to change
     */
    setRenderWindowLayout(name:string, layout:RenderWindowLayout){
        const current = this._renderWindowLayouts[name] ?? {};
        const merged:RenderWindowLayout = {...current};
        for (const [key, value] of Object.entries(layout)) {
            if (value !== undefined) {
                (merged as any)[key] = value;
            }
        }
        const changed = this._renderWindowLayouts[name] === undefined
            || RENDER_WINDOW_LAYOUT_FIELDS.some(field => merged[field] !== current[field]);
        if(!changed){
            return;
        }
        // A new object each time, so React state that holds the old one sees a change.
        this._renderWindowLayouts[name] = merged;
        this.signalEvent(AppState.RENDER_WINDOW_LAYOUT_EVENT, name, merged);
    }

    /**
     * Calls `callback(name, layout)` whenever a render window's layout changes through `setRenderWindowLayout`.
     * Returns a switch that removes the listener (`.deactivate()`).
     */
    addRenderWindowLayoutListener(callback:(name:string, layout:RenderWindowLayout)=>void):ACallbackSwitch{
        return this.addEventListener(AppState.RENDER_WINDOW_LAYOUT_EVENT, callback);
    }

    /** Creates the main WebGL (three.js) render window with a new scene controller of class `controllerClass`. */
    createMainRenderWindow(controllerClass:ClassInterface<ASceneController>){
        this.createRenderWindow(AppStateEnums.MAIN_RENDER_WINDOW, controllerClass);
    }

    /** Returns the scene controller of the render window named `name` (throws if there is no such window). */
    getSceneController(name:string){
        return this.renderWindows[name].sceneController;
    }

    /** The main render window's scene controller. */
    get mainSceneController(){
        return this.getSceneController(AppStateEnums.MAIN_RENDER_WINDOW);
    }

    /**
     * Waits for every render window's scene controller to finish initializing (which initializes the scene
     * model), then, while holding `initMutex`, makes sure `init()` has run (it runs only once; normally
     * `SetAppState` already ran it, so this does nothing more).
     */
    async confirmInitialized(){
        const self = this;
        for(let window_name in this.renderWindows){
            await self.renderWindows[window_name].sceneController.confirmInitialized();
        }
        return self.initMutex.runExclusive(async () => {
            self._initOnce();
        });
    }


    /** Signals the scene model's component update, which re-renders React components listening for it (e.g. the custom GUI content). */
    updateComponents(){
        this.sceneModel.signalComponentUpdate();
    }

    /** Adds a listener for `updateComponents()` signals (forwarded to the scene model). Returns a switch to deactivate it. */
    addComponentUpdateListener(callback:(self:AHandlesEvents)=>void, handle?:string):ACallbackSwitch{
        return this.sceneModel.addComponentUpdateListener(callback, handle);
    }


    /**
     * Creates a render window named `name` with a new `controllerClass` scene controller for `sceneModel`, choosing
     * the backend from the controller class's static `contextType`: a Two.js window for `ContextType.TWOJS`, and a
     * WebGL (three.js) window otherwise (including when the class doesn't say). This is the one place that dispatch
     * happens; `MainApp.tsx` uses it for both the single-window and the multi-window (`RenderWindows`) paths.
     * Use `AppStateEnums.MAIN_RENDER_WINDOW` as `name` for the main window.
     */
    addRenderWindow(name:string, controllerClass:ClassInterface<ASceneController>): ARenderWindow {
        // Compare with the enum's string value rather than importing `ContextType` from ASceneController, which
        // would make this module load the scene module at import time (an import cycle).
        const contextType = (controllerClass as any).contextType;
        if(contextType === "TWOJS"){
            return this.createTwoRenderWindow(name, controllerClass);
        }
        return this.createRenderWindow(name, controllerClass);
    }

    /** Creates a WebGL (three.js) render window named `name` with a new `controllerClass` scene controller for `sceneModel`. */
    createRenderWindow(name:string, controllerClass:ClassInterface<ASceneController>): AGLRenderWindow {
        let sceneController = new controllerClass(this.sceneModel);
        // Name the controller before anything else touches it (the window's constructor calls setRenderWindow).
        sceneController.windowName = name;
        const window = new AGLRenderWindow(sceneController);
        this._installKeyboardDispatcher();
        this.renderWindows[name] = window;
        return window;
    }

    /** Creates a Two.js (2D) render window named `name` with a new `controllerClass` scene controller for `sceneModel`. */
    createTwoRenderWindow(name: string, controllerClass: ClassInterface<ASceneController>): ATwoJSRenderWindow {
        const sceneController = new controllerClass(this.sceneModel);
        // Name the controller before anything else touches it (the window's constructor calls setRenderWindow).
        sceneController.windowName = name;
        const window = new ATwoJSRenderWindow(sceneController);
        this._installKeyboardDispatcher();
        this.renderWindows[name] = window;
        return window;
    }

    /** Creates the main render window as a Two.js (2D) window. */
    createMainTwoRenderWindow(controllerClass: ClassInterface<ASceneController>): ATwoJSRenderWindow {
        return this.createTwoRenderWindow(AppStateEnums.MAIN_RENDER_WINDOW, controllerClass);
    }

    /** Every render window's scene controller, in window order (the main window first). */
    get sceneControllers(): ASceneController[] {
        return Object.values(this.renderWindows).map(w => w.sceneController);
    }

    //##################//--Active window and keyboard routing--\\##################
    //<editor-fold desc="Active window and keyboard routing">
    /**
     * The name of the window keys go to: the window the pointer last entered or pressed in (hover, not DOM focus, so
     * clicking the control panel doesn't take keys away from the scene). `undefined` until the pointer touches a
     * window; key presses then go to the main window. Set by each render window's container listeners
     * (`ARenderWindow.setContainer`).
     */
    activeRenderWindowName: string | undefined = undefined;

    /** Makes `name` the active window (see `activeRenderWindowName`). */
    setActiveRenderWindow(name: string) {
        this.activeRenderWindowName = name;
    }

    /** The active window's scene controller (the main window's if no window is active yet). */
    get activeSceneController(): ASceneController | undefined {
        const name = (this.activeRenderWindowName !== undefined && this.renderWindows[this.activeRenderWindowName])
            ? this.activeRenderWindowName : AppStateEnums.MAIN_RENDER_WINDOW;
        return this.renderWindows[name]?.sceneController;
    }

    /** For each key currently held (by `KeyboardEvent.code`, or `key` if there is no code), the controllers that got its key-down. */
    protected _keyRecipients: Map<string, Set<ASceneController>> = new Map();
    /** True once the document keyboard listeners are installed (`_installKeyboardDispatcher`). */
    protected _keyboardDispatcherInstalled: boolean = false;

    /**
     * Installs the app's only `keydown`/`keyup` listeners on the document (once; called when the first render window
     * is created). They re-dispatch each key event to the scene controllers it is meant for; see `dispatchKeyEvent`.
     */
    protected _installKeyboardDispatcher() {
        if (this._keyboardDispatcherInstalled || typeof document === "undefined") return;
        this._keyboardDispatcherInstalled = true;
        const self = this;
        document.addEventListener("keydown", (e: KeyboardEvent) => self.dispatchKeyEvent(e));
        document.addEventListener("keyup", (e: KeyboardEvent) => self.dispatchKeyEvent(e));
    }

    /**
     * Routes one document key event to scene controllers:
     * - **key-down** goes to the active window's controller (see `activeRenderWindowName`) and to every controller whose
     *   current interaction mode has `receivesGlobalKeys`; the recipients are remembered per key;
     * - **key-up** goes to every controller that received the matching key-down (so a key held while the pointer
     *   moves to another window can't get stuck down), or to the active window's controller if none did.
     *
     * Each recipient gets its own copy of the event (`new KeyboardEvent(e.type, e)`; one event object can't be
     * dispatched twice), dispatched into its `keyboardEventTarget`. The copy carries the original as `originalEvent`
     * (its `target` is the controller's event target, not the element that had focus). If a handler calls
     * `preventDefault()` on a copy, the original's default action is prevented too.
     */
    dispatchKeyEvent(e: KeyboardEvent) {
        const keyID = e.code || e.key;
        let recipients: ASceneController[];
        if (e.type === "keydown") {
            const set = new Set<ASceneController>();
            const active = this.activeSceneController;
            if (active) set.add(active);
            for (const controller of this.sceneControllers) {
                if ((controller.interactionMode as any)?.receivesGlobalKeys) set.add(controller);
            }
            const held = this._keyRecipients.get(keyID) ?? new Set<ASceneController>();
            set.forEach(c => held.add(c));
            this._keyRecipients.set(keyID, held);
            recipients = Array.from(set);
        } else {
            const held = this._keyRecipients.get(keyID);
            this._keyRecipients.delete(keyID);
            const active = this.activeSceneController;
            recipients = held && held.size > 0 ? Array.from(held) : (active ? [active] : []);
        }
        for (const controller of recipients) {
            const copy = new KeyboardEvent(e.type, e);
            (copy as any).originalEvent = e;
            controller.keyboardEventTarget.dispatchEvent(copy);
            if (copy.defaultPrevented && e.cancelable) {
                e.preventDefault();
            }
        }
    }
    //</editor-fold>

    //##################//--Global named interaction modes--\\##################
    //<editor-fold desc="Global interaction modes">
    /**
     * The app's current interaction mode name. Interaction modes are global: a name like `"Edit"` is one app-wide
     * state, and each window supplies its own implementation of the names it supports. `undefined` until a mode is
     * chosen.
     */
    activeInteractionModeName: string | undefined = undefined;

    /** For each registered interaction mode name, the controllers that define a mode with that name. */
    protected _interactionModeControllers: Map<string, Set<ASceneController>> = new Map();
    /** True once a controller has asked for the control-panel dropdown (`updateInteractionModeControl`). */
    protected _interactionModeControlShown: boolean = false;
    /** True once the dropdown's state listener is installed (`wireInteractionModeControl`). */
    protected _interactionModeControlWired: boolean = false;
    /** The value last pushed to the dropdown, so the panel echoing it back isn't treated as a choice. */
    protected _interactionModeControlValue: string | undefined = undefined;

    /** Records that `controller` defines a mode named `name` (called by `ASceneController.defineInteractionMode`). */
    registerInteractionModeName(name: string, controller: ASceneController) {
        let set = this._interactionModeControllers.get(name);
        if (set === undefined) {
            set = new Set();
            this._interactionModeControllers.set(name, set);
        }
        set.add(controller);
    }

    /** Records that `controller` no longer defines `name`; the name disappears when no controller defines it. */
    unregisterInteractionModeName(name: string, controller: ASceneController) {
        const set = this._interactionModeControllers.get(name);
        if (!set) return;
        set.delete(controller);
        if (set.size === 0) this._interactionModeControllers.delete(name);
    }

    /** Unregisters every mode name `controller` defined (it cleared all of its modes). */
    unregisterAllInteractionModeNames(controller: ASceneController) {
        for (const name of Array.from(this._interactionModeControllers.keys())) {
            this.unregisterInteractionModeName(name, controller);
        }
    }

    /** Every registered interaction mode name, in the order names were first registered. */
    get interactionModeNames(): string[] {
        return Array.from(this._interactionModeControllers.keys());
    }

    /**
     * The names the interaction-mode dropdown offers: the union, across all controllers, of the names of modes with
     * `isGUISelectable` (so each window's default mode is never listed).
     */
    getGUISelectableInteractionModeNames(): string[] {
        const names: string[] = [];
        this._interactionModeControllers.forEach((controllers, name) => {
            for (const c of Array.from(controllers)) {
                if (c.interactionModes[name]?.isGUISelectable) {
                    names.push(name);
                    return;
                }
            }
        });
        return names;
    }

    /**
     * Makes `name` the app's interaction mode: every controller that defines a mode named `name` activates it, and
     * every other controller activates its default mode. Then updates the dropdown, if one is shown. Scene code
     * reaches this through `controller.setCurrentInteractionMode(name)`; the dropdown calls it too.
     */
    setActiveInteractionMode(name: string) {
        this.activeInteractionModeName = name;
        const controllers = new Set<ASceneController>(this.sceneControllers);
        this._interactionModeControllers.forEach(set => set.forEach(c => controllers.add(c)));
        controllers.forEach(controller => {
            controller._silentSetCurrentInteractionMode(
                controller.isInteractionModeDefined(name) ? name : BasicInteractionModes.default
            );
        });
        if (this._interactionModeControlShown) {
            this.updateInteractionModeControl();
        }
    }

    /**
     * Shows or refreshes the control panel's single interaction-mode dropdown (app-state key
     * `INTERACTION_MODE_APP_STATE_KEY`): its options are `getGUISelectableInteractionModeNames()` and its value is the
     * active mode. The starter controllers call this when their modes change (so a scene built on a bare
     * `AGLSceneController`/`ATwoJSSceneController`, which never calls it, gets no dropdown, as before). Does nothing
     * until there is at least one selectable name.
     */
    updateInteractionModeControl() {
        const names = this.getGUISelectableInteractionModeNames();
        if (names.length === 0 && !this._interactionModeControlShown) return;
        this._interactionModeControlShown = true;
        const active = this.activeInteractionModeName;
        const value = (active !== undefined && names.includes(active)) ? active : (names[0] ?? "");
        this._interactionModeControlValue = value;
        this.setSelectionControl(INTERACTION_MODE_APP_STATE_KEY, value, names);
        // setSelectionControl replaces the dropdown's spec, but not the value stored for it (in `stateValues` and in
        // the panel's store). Without this line the panel keeps showing the previous mode, reports it back when it
        // re-renders, and the dropdown listener switches back to it, so switching modes from code after the panel is
        // drawn (e.g. on a key press) would not stick. `syncControlPanelValue` doesn't notify listeners, so it doesn't
        // loop, and it skips the panel's store until the panel has the dropdown.
        this.syncControlPanelValue(INTERACTION_MODE_APP_STATE_KEY, value);
        this.updateControlPanel();
    }

    /**
     * Makes choosing a mode in the dropdown call `setActiveInteractionMode`. Installed once (the starter controllers
     * call it from `_beforeInitScene`). The panel echoing back the value this app state last showed is ignored.
     */
    wireInteractionModeControl() {
        if (this._interactionModeControlWired) return;
        this._interactionModeControlWired = true;
        const self = this;
        this.addStateValueListener(INTERACTION_MODE_APP_STATE_KEY, (v: string) => {
            if (v === undefined || v === "" || v === self._interactionModeControlValue) return;
            if (v !== self.activeInteractionModeName) {
                self.setActiveInteractionMode(v);
            }
        });
    }
    //</editor-fold>
}


/**
 * Creates the global {@link AppState} for `sceneModel` and installs it with `SetAppState`. Called once at app
 * startup (in `MainApp.tsx`), before the scene model's `initAppState`.
 *
 * If an app state already exists (e.g., after a hot reload), it logs a warning and returns the existing one
 * unchanged; `sceneModel` is not used in that case.
 */
export function CreateAppState(sceneModel:ASceneModel):AppState{
    let appState = CheckAAppState() as AppState;
    if(appState===undefined){
        appState = new AppState(sceneModel);
        SetAppState(appState);
    }else{
        console.warn(`CreateAppState: an app state already exists; returning the existing one.`);
    }
    return appState;
}
