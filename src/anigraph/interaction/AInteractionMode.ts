import {AInteraction} from "./AInteraction";
import {HasInteractions} from "../base/amvc/HasInteractions";
import {CallbackType} from "../basictypes";
import {AWheelInteractionCallback} from "./AWheelInteraction";
import {ADragInteractionCallback} from "./ADragInteraction";
import {AKeyboardInteraction, KeyDownStateMap} from "./DOM";

/** Minimal shape of an interaction mode. */
export interface AInteractionModeInterface{
    interactions:AInteraction;
}

/** Built-in interaction mode names. Every {@link AInteractionModeMap} starts with a `default` mode. */
export enum BasicInteractionModes{
    default='default'
}


/** Event names for pointer lock being acquired or released. */
export enum PointerLockEvents{
    Lock="PointerLock_Lock",
    Unlock="PointerLock_Unlock",
}

/**
 * Optional standard callbacks for mouse, keyboard, and mode lifecycle events. Scene interaction modes (e.g.
 * `ASceneInteractionMode`) connect them to their interactions. For the pointer callbacks, `ASceneInteractionMode`
 * sends each press to the most specific handlers the mode defines: right presses to `onRightDrag*` if any is defined,
 * middle presses to `onMiddleDrag*` if any is defined, otherwise to the generic `onDrag*` if the button is in the
 * mode's `dragButtons` option (default: left only). `onClick` / `onRightClick` / `onMiddleClick` fire on release,
 * after the drag end, if the press didn't move more than the mode's `clickSlopPixels`. `onDoubleClick` fires on the
 * second press of a double-click (before that press's drag start); `onPointerEnter`/`onPointerLeave` when the pointer
 * enters or leaves the element; `onHoverEnter`/`onHoverExit` when the pickable node under the pointer changes (picking
 * runs only if one of them is defined); `onPinch` for trackpad pinches (Ctrl+wheel).
 */
export interface HasInteractionModeCallbacks {
    onKeyDown?:CallbackType|undefined;
    onKeyUp?:CallbackType|undefined;
    onMouseMove?:CallbackType|undefined;
    onWheelMove?:AWheelInteractionCallback|undefined;
    onDragStart?:ADragInteractionCallback|undefined;
    onDragMove?:ADragInteractionCallback|undefined;
    onDragEnd?:ADragInteractionCallback|undefined;
    onClick?:CallbackType|undefined;
    onRightClick?:CallbackType|undefined;
    onMiddleClick?:CallbackType|undefined;
    onRightDragStart?:ADragInteractionCallback|undefined;
    onRightDragMove?:ADragInteractionCallback|undefined;
    onRightDragEnd?:ADragInteractionCallback|undefined;
    onMiddleDragStart?:ADragInteractionCallback|undefined;
    onMiddleDragMove?:ADragInteractionCallback|undefined;
    onMiddleDragEnd?:ADragInteractionCallback|undefined;
    onDoubleClick?:ADragInteractionCallback|undefined;
    onPointerEnter?:CallbackType|undefined;
    onPointerLeave?:CallbackType|undefined;
    /** `(node, event)`: the pickable node under the pointer changed to `node`. */
    onHoverEnter?:CallbackType|undefined;
    /** `(node, event)`: the pointer is no longer over `node`. */
    onHoverExit?:CallbackType|undefined;
    /** `(event, scaleFactor)`: a trackpad pinch; `scaleFactor > 1` means fingers spreading (zoom in). */
    onPinch?:CallbackType|undefined;
    afterActivate?:CallbackType|undefined;
    afterDeactivate?:CallbackType|undefined;
    beforeActivate?:CallbackType|undefined;
    beforeDeactivate?:CallbackType|undefined;
    dispose?:CallbackType|undefined;
}

/**
 * The name of every callback in {@link HasInteractionModeCallbacks}. {@link SetInteractionCallbacks} copies exactly
 * these, so adding a callback means adding its name here (and to the interface). The type
 * {@link InteractionModeCallbackNamesAreComplete} fails to compile if the two ever disagree.
 */
export const InteractionModeCallbackNames = [
    'onKeyDown',
    'onKeyUp',
    'onMouseMove',
    'onWheelMove',
    'onDragStart',
    'onDragMove',
    'onDragEnd',
    'onClick',
    'onRightClick',
    'onMiddleClick',
    'onRightDragStart',
    'onRightDragMove',
    'onRightDragEnd',
    'onMiddleDragStart',
    'onMiddleDragMove',
    'onMiddleDragEnd',
    'onDoubleClick',
    'onPointerEnter',
    'onPointerLeave',
    'onHoverEnter',
    'onHoverExit',
    'onPinch',
    'afterActivate',
    'afterDeactivate',
    'beforeActivate',
    'beforeDeactivate',
    'dispose',
] as const;

/** One of the {@link InteractionModeCallbackNames}. */
export type InteractionModeCallbackName = typeof InteractionModeCallbackNames[number];

/** Compiles only if `T` is `never`; used to check that a set of names is empty. */
type AssertNever<T extends never> = T;
/**
 * Compile-time check that {@link InteractionModeCallbackNames} lists every key of
 * {@link HasInteractionModeCallbacks} and nothing else. It is exported only so that linters don't flag it as unused.
 */
export type InteractionModeCallbackNamesAreComplete = AssertNever<
    Exclude<keyof HasInteractionModeCallbacks, InteractionModeCallbackName> |
    Exclude<InteractionModeCallbackName, keyof HasInteractionModeCallbacks>
>;

/**
 * An object that records which interaction callbacks were supplied from outside, i.e. passed in a callbacks object
 * rather than defined as the object's own methods. {@link SetInteractionCallbacks} fills this in. Interaction
 * modes use it to tell "the scene asked for this callback" apart from "this is the class's do-nothing default".
 */
export interface TracksProvidedInteractionCallbacks{
    _providedInteractionCallbacks?:Set<InteractionModeCallbackName>;
}

/**
 * Copies each callback defined in `interactionCallbacks` onto `owner` (callbacks that are missing or undefined
 * are left alone).
 *
 * When `interactionCallbacks` is a different object from `owner` (e.g. the callbacks object passed to a mode's
 * constructor), the names copied are also added to `owner._providedInteractionCallbacks`. Copying an object's own
 * methods onto itself (`SetInteractionCallbacks(mode, mode, true)`, which modes do to bind their methods) is not
 * recorded, because every method then counts as present, including do-nothing defaults.
 *
 * @param owner the object to receive the callbacks
 * @param interactionCallbacks the callbacks to copy
 * @param bind if true, each copied callback is bound so that `this` is `owner`
 */
export function SetInteractionCallbacks(owner:HasInteractionModeCallbacks & TracksProvidedInteractionCallbacks,
                                        interactionCallbacks:HasInteractionModeCallbacks,
                                        bind:boolean){
    const recordProvided = (interactionCallbacks !== owner);
    for(const name of InteractionModeCallbackNames){
        // `in` (rather than an own-property check) also finds methods inherited from a class, as before.
        const callback = (name in interactionCallbacks) ? interactionCallbacks[name] : undefined;
        if(!callback){
            continue;
        }
        (owner as any)[name] = bind ? (callback as (...args:any[])=>any).bind(owner) : callback;
        if(recordProvided){
            if(owner._providedInteractionCallbacks === undefined){
                owner._providedInteractionCallbacks = new Set<InteractionModeCallbackName>();
            }
            owner._providedInteractionCallbacks.add(name);
        }
    }
}

/**
 * A named set of interactions that are turned on and off together -- e.g. a "camera orbit" mode versus a
 * "select objects" mode. A controller keeps its modes in an {@link AInteractionModeMap} and activates one at a
 * time. Activating a mode activates all of its interactions; deactivating it deactivates them and clears
 * `modeState`.
 */
export class AInteractionMode implements TracksProvidedInteractionCallbacks{
    /** The mode's name (its key in the mode map). */
    public name!:string;
    public _owner!:HasInteractions;

    /**
     * The callbacks that were passed in from outside (e.g. the callbacks object given to a mode's constructor),
     * recorded by {@link SetInteractionCallbacks}. A subclass's own method overrides are not listed here; see
     * `ASceneInteractionMode.definesInteractionCallback`, which checks both.
     */
    public _providedInteractionCallbacks:Set<InteractionModeCallbackName>=new Set<InteractionModeCallbackName>();

    /** The controller (or other object) that owns this mode and its interactions. */
    get owner(){
        return this._owner;
    }


    protected interactions:AInteraction[]=[];

    /**
     * Optional callbacks run before/after activation and deactivation, for setup or teardown. They are called by
     * the public `beforeActivate`/`afterActivate`/... methods and can be set at run time with
     * `setBeforeActivateCallback` and friends.
     */
    protected _afterActivate!:(...args:any[])=>any;
    protected _afterDeactivate!:(...args:any[])=>any
    protected _beforeActivate!:(...args:any[])=>any;
    protected _beforeDeactivate!:(...args:any[])=>any

    /** A dictionary for arbitrary state associated with the mode. Cleared every time the mode is deactivated. */
    public modeState:{[name:string]:any}={};
    /** Sets `modeState[name]`. */
    setModeState(name:string, value:any){this.modeState[name]=value;}
    /** Returns `modeState[name]`. */
    getModeState(name:string){return this.modeState[name];}
    /** Empties `modeState`. */
    clearModeState(){this.modeState={};}

    /**
     * Lifecycle hooks called around `activate()`/`deactivate()`. By default each calls the matching callback
     * set with `setAfterActivateCallback` etc. (if any); subclasses can override them.
     */
    afterActivate(...args:any[]){if(this._afterActivate) {this._afterActivate(...args);}}
    afterDeactivate(...args:any[]){if(this._afterDeactivate) {this._afterDeactivate(...args);}}
    beforeActivate(...args:any[]){if(this._beforeActivate) {this._beforeActivate(...args);}}
    beforeDeactivate(...args:any[]){if(this._beforeDeactivate) {this._beforeDeactivate(...args);}}

    /** Binds the lifecycle hooks to this instance. Called by the constructor. */
    bindMethods(){
        this.afterActivate = this.afterActivate.bind(this);
        this.afterDeactivate = this.afterDeactivate.bind(this);
        this.beforeActivate = this.beforeActivate.bind(this);
        this.beforeDeactivate = this.beforeDeactivate.bind(this);
    }

    /** Whether the mode is currently active. */
    public active:boolean=false;

    /** Whether this mode should be offered as a choice in the control panel (see {@link AInteractionModeMap.getGUISelectableModesList}). */
    public isGUISelectable:boolean=true;

    /**
     * Whether this mode hears key presses from every window. The app state sends each key press to the window under
     * the pointer (the active window) only; a controller whose current mode sets this also gets every key (e.g. for a
     * global pause key). With one window, every key reaches it either way.
     */
    public receivesGlobalKeys:boolean=false;

    /**
     * @param name the name of the mode
     * @param owner the controller that is using this mode
     */
    constructor(name?:string, owner?:HasInteractions, ...args:any[]){
        if(name) this.name = name;
        if(owner) this._owner = owner;
        this.bindMethods();
    }

    /** Returns the mode's keyboard interactions. */
    getKeyboardInteractions():AKeyboardInteraction[]{
        let keyboardInteractions:AKeyboardInteraction[]=[];
        for(let i of this.interactions){
            if(i instanceof AKeyboardInteraction){
                keyboardInteractions.push(i);
            }
        }
        return keyboardInteractions;
    }

    /**
     * Returns the key-down state of the mode's keyboard interaction (see {@link AKeyboardInteraction.keysDownState}),
     * or `{}` if it has none. If there are several keyboard interactions it warns and uses the first one, so use
     * just one per mode.
     */
    getKeyDownState():KeyDownStateMap{
        let keyboardInteractions = this.getKeyboardInteractions();
        if(keyboardInteractions.length===1){
            return keyboardInteractions[0].keysDownState;
        }else if(keyboardInteractions.length>1){
            console.warn("THERE WERE MULTIPLE KEYBOARD INTERACTIONS!")
            console.warn(keyboardInteractions);
            return keyboardInteractions[0].keysDownState;
        }else{
            return {};
        }
    }

    /**
     * Adds `interaction` to the mode, activating or deactivating it to match the mode, and sets its owner to the
     * mode's owner. Throws if the interaction already has an owner (an interaction belongs to one mode).
     */
    addInteraction(interaction:AInteraction){
        // if(this.active){
        //     throw new Error("Cannot add interactions to an active interaction mode!");
        // }
        // Check ownership first, so a rejected interaction is never registered or switched on/off.
        if(interaction.owner){
            throw new Error('interaction already has owner!');
        }
        this.interactions.push(interaction);
        if(this.active && !interaction.active){
            interaction.activate();
        }
        if(!this.active && interaction.active){
            interaction.deactivate();
        }
        interaction.owner = this.owner;
    }

    /** Deactivates the mode: runs `beforeDeactivate`, deactivates every interaction, clears `modeState`, then runs `afterDeactivate`. */
    deactivate(){
        this.beforeDeactivate();
        for (let interaction of this.interactions) {
            interaction.deactivate();
        }
        this.clearModeState();
        this.afterDeactivate();
        this.active=false;
    }

    /** Activates the mode: runs `beforeActivate`, activates every interaction, then runs `afterActivate`. */
    activate(){
        this.beforeActivate();
        for (let interaction of this.interactions) {
            interaction.activate();
        }
        this.afterActivate();
        this.active=true;
    }

    /** Sets the callback run after the mode is activated. */
    setAfterActivateCallback(callback:(...args:any[])=>any){
        this._afterActivate = callback;
    }

    /** Sets the callback run before the mode is activated. */
    setBeforeActivateCallback(callback:(...args:any[])=>any){
        this._beforeActivate = callback;
    }

    /** Sets the callback run after the mode is deactivated. */
    setAfterDeactivateCallback(callback:(...args:any[])=>any){
        this._afterDeactivate = callback;
    }

    /** Sets the callback run before the mode is deactivated. */
    setBeforeDeactivateCallback(callback:(...args:any[])=>any){
        this._beforeDeactivate = callback;
    }

    /**
     * Per-frame update hook; does nothing by default. Subclasses can override it for time-based behavior.
     * @param t the current time
     */
    timeUpdate(t:number, ...args:any[]){
    }
}


