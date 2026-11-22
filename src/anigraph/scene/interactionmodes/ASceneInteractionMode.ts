
import {
    ADragInteraction,
    AKeyboardInteraction,
    SetInteractionCallbacks,
    AInteraction,
    AInteractionEvent,
    AInteractionMode,
    ADOMPointerMoveInteraction, ARightClickInteraction,
    MouseButton,
} from "../../interaction";
import {ADragInteractionBase, PointerEvents} from "../../interaction";
import type {ADragInteractionCallback, ADragPressRoute} from "../../interaction";
import {ACamera} from "../../math";
import type {CameraModelInterface} from "../camera";
import {ALabel, GetClassLabel} from "../../base";
import {V2, Vec2} from "../../math";
import {AWheelInteraction} from "../../interaction/AWheelInteraction";
import type {ASceneController, HitList} from "../ASceneController";
import type {HasInteractionModeCallbacks, InteractionModeCallbackName} from "../../interaction";
import type {ANodeModel} from "../nodeModel";

/**
 * Per-mode input settings, passed to the {@link ASceneInteractionMode} constructor (4th argument) or to
 * `ASceneController.createNewInteractionMode(name, callbacks, options)`. Every field is optional; omitted fields use
 * the defaults shown. After construction the full set is on `mode.options`, which is read at every press, so a change
 * applies from the next press (a drag in progress keeps the handlers it started with).
 */
export interface ASceneInteractionModeOptions {
    /**
     * Buttons whose drags go to the generic `onDrag*` callbacks. Default `[MouseButton.Left]`. A right or middle press
     * goes to `onRightDrag*` / `onMiddleDrag*` instead whenever the mode defines any of those, whatever this says.
     */
    dragButtons?: MouseButton[];
    /** How far (pixels) a press may move and still count as a click. Default 3. */
    clickSlopPixels?: number;
    /**
     * If true (the default), `onClick` does not fire after a press that moved more than `clickSlopPixels` (a drag).
     * Set it to false to get a click at the end of every left press, as before. `onRightClick` and `onMiddleClick`
     * always use the slop.
     */
    suppressClickAfterDrag?: boolean;
    /** Longest time (ms) from a click's release to the next press for the two to make a double-click. Default 350. */
    doubleClickMs?: number;
    /** Farthest (pixels) the second press may be from the first click's release. Default 5. */
    doubleClickSlopPixels?: number;
    /**
     * If true, a click is held back for `doubleClickMs` and dropped if the press that follows makes a double-click, so
     * the mode sees either `onClick` or `onDoubleClick`, never both. Every single click then arrives `doubleClickMs`
     * late (with the release event's position). Only applies while the mode defines `onDoubleClick`. Default false.
     */
    delayClickForDoubleClick?: boolean;
    /**
     * If true (the default), page-scrolling keys (the arrows, Space, Page Up/Down, Home, End) don't scroll the page
     * while the pointer is over this mode's window, so a mode that moves things with the arrow keys doesn't also scroll
     * a page taller than the window. The mode still gets the key. Keys with Ctrl, Cmd or Alt held, keys typed into a
     * text field, and keys pressed while the pointer is elsewhere on the page are left alone. This matches the wheel,
     * which never scrolls the page over a mode's window. Set it to false to let those keys scroll the page.
     */
    preventScrollKeys?: boolean;
}

/** {@link ASceneInteractionModeOptions} with every field filled in; the type of `ASceneInteractionMode.options`. */
export type ASceneInteractionModeSettings = Required<ASceneInteractionModeOptions>;

/** Whether the browser reports a macOS platform (where Ctrl+click means right click). False outside a browser. */
function IsMacPlatform(): boolean {
    if (typeof navigator === "undefined") return false;
    const platform = (navigator as any).userAgentData?.platform ?? navigator.platform ?? "";
    return /mac/i.test(platform);
}

/** The callbacks that make right-button presses go to right-drag handlers. */
const RightDragCallbackNames = ['onRightDragStart', 'onRightDragMove', 'onRightDragEnd'] as const;
/** The callbacks that make middle-button presses go to middle-drag handlers. */
const MiddleDragCallbackNames = ['onMiddleDragStart', 'onMiddleDragMove', 'onMiddleDragEnd'] as const;

/**
 * Base interaction mode for scene controllers (both Three.js and Two.js). It listens for keyboard, pointer-move,
 * wheel, and press/drag input on the render window's container and forwards each to a same-named method. Those
 * methods do nothing by default.
 *
 * To make a mode, either subclass and override the callbacks you need, or pass callbacks to
 * {@link ASceneController.createNewInteractionMode}. It also gives easy access to the scene's camera and to picking
 * (`getNodeAtCursor`, `getNodeModelAtCursor`).
 *
 * **Presses.** One {@link ADragInteraction} handles every press, and decides at the press which callbacks get it,
 * the most specific first:
 * 1. a right press goes to `onRightDragStart/Move/End` if the mode defines any of them;
 * 2. a middle press goes to `onMiddleDragStart/Move/End` if the mode defines any of them;
 * 3. otherwise, the press goes to the generic `onDragStart/Move/End` if its button is in `options.dragButtons`
 *    (default: left only);
 * 4. otherwise, the press gets no drag callbacks.
 *
 * On release, after the drag end, the click for that button fires (`onClick`, `onRightClick`, `onMiddleClick`) if
 * the pointer stayed within `options.clickSlopPixels`. Left clicks also fire after a drag if
 * `options.suppressClickAfterDrag` is false. A cancelled press never clicks. The drag start fires on the press, before
 * it is known whether the gesture is a click or a drag; drag code that should ignore the wobble of a click can check
 * `interaction.exceededClickSlop`.
 *
 * On macOS, a left press with Ctrl held is routed as a right press (trackpad users right-click this way). The
 * browser's context menu is always blocked on the canvas, and middle-button autoscroll is blocked whenever the mode
 * handles the middle button (any `onMiddle*` callback, or `Middle` in `dragButtons`).
 *
 * **Double-clicks** (only while the mode defines `onDoubleClick`, so modes that don't keep every fast click): a press
 * of the same button within `options.doubleClickMs` and `options.doubleClickSlopPixels` of the previous click's
 * release fires `onDoubleClick` on that second press, **before** its drag start (so a double-click can create
 * something the drag then moves), sets `interaction.doubleClickPress`, and its release fires no click. With
 * `options.delayClickForDoubleClick`, single clicks wait `doubleClickMs` and are dropped if a double-click follows.
 *
 * **Pointer enter/leave and hover.** `onPointerEnter`/`onPointerLeave` fire when the pointer enters or leaves the
 * element. `onHoverEnter(node, event)`/`onHoverExit(node, event)` fire when the frontmost pickable node under the
 * pointer changes (picking on pointer moves runs only if the mode defines one of them). Leaving fires `onHoverExit`
 * for the hovered node, then `onPointerLeave`. During a press, both wait until the press ends (and hover doesn't change
 * while a captured drag is outside the element). Deactivating the mode fires `onHoverExit` for the hovered node.
 *
 * **Wheel and pinch.** `event.wheelDelta` is the scroll in pixels. A Ctrl+wheel event (how browsers report a trackpad
 * pinch) goes to `onPinch(event, scaleFactor)` if the mode defines it, otherwise to `onWheelMove` as before.
 *
 * **Building blocks.** A subclass that wants only some inputs (e.g. to let the page scroll over its window) can
 * override `setupInteractions` and add just the builders it needs: {@link createKeyboardInteraction},
 * {@link createPointerMoveInteraction}, {@link createWheelInteraction}, {@link createPressInteraction},
 * {@link createEnterLeaveInteraction}, {@link createContextMenuSuppressor}, {@link createMiddleButtonSuppressor}.
 *
 * **Options in subclasses.** Don't declare a class field named `options`: class fields are assigned after `super()`
 * returns, so it would replace the whole options object, including the caller's. Merge defaults in the `super` call
 * (`super(name, owner, callbacks, {clickSlopPixels: 4, ...options})`) or set single values in the constructor body
 * (`this.options.clickSlopPixels = 4`).
 */
@ALabel("ASceneInteractionMode")
export class ASceneInteractionMode extends AInteractionMode implements HasInteractionModeCallbacks {

    /**
     * This mode class's own label (see `GetClassLabel`): the default name it's stored under in the
     * interaction mode map.
     */
    static InteractionModeClassName(): string {
        return GetClassLabel(this, true);
    }

    // onKeyDown!:CallbackType;
    // Default input callbacks: all do nothing. Override the ones you need (or pass them to the constructor).
    /** Called when a key is pressed. */
    onKeyDown(event:AInteractionEvent, interaction:AKeyboardInteraction){}
    /** Called when a key is released. */
    onKeyUp(event:AInteractionEvent, interaction:AKeyboardInteraction){}
    /** Called when the mouse wheel moves. */
    onWheelMove(event:AInteractionEvent, interaction?:AWheelInteraction){}
    /** Called when the pointer moves. */
    onMouseMove(event:AInteractionEvent, interaction?: ADOMPointerMoveInteraction){}
    /** Called when a drag starts (a button in `options.dragButtons` pressed; see the class docs for routing). */
    onDragStart(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called as the pointer moves during a drag. */
    onDragMove(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called when a drag ends (button released, or the pointer cancelled). */
    onDragEnd(event:AInteractionEvent, interaction:ADragInteraction){}
    /**
     * Called on release of a left press that stayed within `options.clickSlopPixels` (after any drag end). With
     * `options.suppressClickAfterDrag` false, also after a left drag. `event` is the release event.
     */
    onClick(event:AInteractionEvent, interaction:ADragInteraction){}
    /**
     * Called on release of a right press (or a Ctrl+left press on macOS) that stayed within the click slop, after any
     * right-drag end. A right drag doesn't fire it. `event` is the release event.
     */
    onRightClick(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called on release of a middle press that stayed within the click slop, after any middle-drag end. */
    onMiddleClick(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called when a right-button drag starts. Defining any `onRightDrag*` sends right presses here instead of `onDrag*`. */
    onRightDragStart(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called as the pointer moves during a right-button drag. */
    onRightDragMove(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called when a right-button drag ends. */
    onRightDragEnd(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called when a middle-button drag starts. Defining any `onMiddleDrag*` sends middle presses here instead of `onDrag*`. */
    onMiddleDragStart(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called as the pointer moves during a middle-button drag. */
    onMiddleDragMove(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called when a middle-button drag ends. */
    onMiddleDragEnd(event:AInteractionEvent, interaction:ADragInteraction){}
    /**
     * Called on the second press of a double-click (any button: check `event.button`), before that press's drag start.
     * Defining it turns on double-click detection (see the class docs).
     */
    onDoubleClick(event:AInteractionEvent, interaction:ADragInteraction){}
    /** Called when the pointer enters the element. */
    onPointerEnter(event:AInteractionEvent){}
    /** Called when the pointer leaves the element (after `onHoverExit`; held back until a press in progress ends). */
    onPointerLeave(event:AInteractionEvent){}
    /** Called when `node` becomes the frontmost pickable node under the pointer. Defining it turns on hover picking. */
    onHoverEnter(node:ANodeModel, event:AInteractionEvent|undefined){}
    /** Called when the pointer is no longer over `node` (`event` is undefined when the mode is deactivated). */
    onHoverExit(node:ANodeModel, event:AInteractionEvent|undefined){}
    /**
     * Called for a trackpad pinch (a Ctrl+wheel event). `scaleFactor` is multiplicative: `> 1` means fingers spreading
     * (zoom in). If this isn't defined, pinches arrive at `onWheelMove` with `ctrlKey` set.
     */
    onPinch(event:AInteractionEvent, scaleFactor:number){}

    /**
     * Whether a Ctrl+left press counts as a right press. True on macOS (detected from the browser), false elsewhere.
     * Tests and unusual setups can change it; it is read at every press.
     */
    static TreatCtrlClickAsRightClick: boolean = IsMacPlatform();

    /** The clock double-click timing uses, in milliseconds. Tests can replace it. */
    static Now: () => number = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

    /** How strongly a pinch's wheel delta (pixels) scales: `scaleFactor = exp(-wheelDelta.y * PinchSensitivity)`. */
    static PinchSensitivity: number = 0.01;
    /**
     * The largest wheel delta (pixels) one pinch event can use. Trackpad pinches send small deltas (a few pixels), but a
     * real mouse wheel with Ctrl held sends ~100 per notch, which would otherwise zoom ~2.7x per notch.
     */
    static PinchMaxDeltaPixels: number = 25;

    /** Returns a fresh copy of the default options (see {@link ASceneInteractionModeOptions}). */
    static DefaultOptions(): ASceneInteractionModeSettings {
        return {
            dragButtons: [MouseButton.Left],
            clickSlopPixels: 3,
            suppressClickAfterDrag: true,
            doubleClickMs: 350,
            doubleClickSlopPixels: 5,
            delayClickForDoubleClick: false,
            preventScrollKeys: true,
        };
    }

    /**
     * This mode's input settings: the defaults, overridden by the options passed to the constructor. Read at every
     * press, so changes apply from the next press. Subclasses must not redeclare this as a class field (see the class
     * docs).
     */
    options!: ASceneInteractionModeSettings;

    // Per-mode input state for double-click, hover, enter/leave and pinch. Plain fields with no initializers are fine in this base class (it
    // has no fields that subclasses must not redeclare apart from `options`), but they are reset in `deactivate`.
    /** The last click that could start a double-click: its routed button, time (ms) and release position. */
    protected _lastClick?: { button: MouseButton, time: number, position: Vec2 | null };
    /** A click held back by `delayClickForDoubleClick`, with its timer. */
    protected _pendingClick?: { timer: ReturnType<typeof setTimeout>, fire: () => void };
    /** Whether the pointer is over the element: `undefined` until an enter or leave is seen after activation. */
    protected _pointerInside?: boolean;
    /** A pointer-leave that arrived during a press, delivered when the press ends. */
    protected _pendingLeave?: AInteractionEvent;
    /** The node the pointer is over (for `onHoverEnter`/`onHoverExit`). */
    protected _hoveredNode?: ANodeModel;

    /** The scene controller this mode belongs to. */
    get owner():ASceneController{
        return this._owner as ASceneController;
    }

    // onKeyUp!:CallbackType;
    // onMouseMove!:CallbackType;
    // onWheelMove!:AWheelInteractionCallback;
    // onDragStart!:ADragInteractionCallback;
    // onDragMove!:ADragInteractionCallback;
    // onDragEnd!:ADragInteractionCallback;

    // new ASceneInteractionMode(
    //     name,
    //     owner,
    //     {
    //         onKeyDown: (event:AInteractionEvent, interaction:AKeyboardInteraction)=>{},
    //         onKeyUp:(event:AInteractionEvent, interaction:AKeyboardInteraction)=>{},
    //         onDragStart:(event:AInteractionEvent, interaction:ADragInteraction)=>{},
    //         onDragMove:(event:AInteractionEvent, interaction:ADragInteraction)=>{},
    //         onDragEnd:(event:AInteractionEvent, interaction:ADragInteraction)=>{},
    //         // onClick:(event:AInteractionEvent)=>{},
    //         // afterActivate:(...args:any[])=>{},
    //         // afterDeactivate:(...args:any[])=>{},
    //         // beforeActivate:(...args:any[])=>{},
    //         // beforeDeactivate:(...args:any[])=>{},
    //         //dispose:()=>{},
    //     }
    // )

    /**
     * Sets up the mode's callbacks: the class's own methods, overridden by any in `interactionCallbacks`. If `owner`
     * is given, also calls `init(owner)` to start listening for input; otherwise call `init` yourself later.
     * @param name the mode's name; defaults to the class's label (`serializationLabel`)
     * @param owner the scene controller this mode belongs to
     * @param interactionCallbacks optional callbacks that replace the class's own `onKeyDown`, `onDragStart`, etc.
     * @param options optional input settings (see {@link ASceneInteractionModeOptions}); omitted fields use defaults
     */
    constructor(name?:string, owner?:ASceneController,
                interactionCallbacks?:HasInteractionModeCallbacks,
                options?:ASceneInteractionModeOptions,
                ...args:any[]) {
        super(name, owner);
        // Set before init() below, which builds the interactions (they read the options at each press).
        this.options = {...ASceneInteractionMode.DefaultOptions(), ...options};
        //Set and bind default interaction callbacks if they are defined for class
        SetInteractionCallbacks(this, this, true);

        //Override with any custom callbacks provided in the argument to the constructor.
        if(interactionCallbacks) {
            SetInteractionCallbacks(this, interactionCallbacks, false);
        }
        if(name === undefined){
            this.name = this.serializationLabel;
        }
        this.isGUISelectable = true;
        if(owner){
            this.init(this.owner);
        }
    }


    /**
     * Creates the input interactions and connects them to this mode's callbacks. Called by `init`. It adds every
     * builder below: keyboard, pointer move (with hover), wheel (with pinch), presses (routing, clicks, double-clicks),
     * pointer enter/leave, context-menu suppression and middle-button autoscroll suppression.
     *
     * Every interaction is always created. The callback methods are always defined (the base class gives each a
     * no-op default, and `SetInteractionCallbacks` only ever replaces one with another function), so an input you
     * don't handle just reaches a callback that does nothing. Callbacks are looked up when each event arrives, so
     * replacing one later takes effect.
     *
     * A subclass may override this and add only some builders, e.g. leaving out the wheel and context-menu
     * suppression so the page can scroll over its window and show its context menu.
     */
    setupInteractions(){
        this.addInteraction(this.createKeyboardInteraction());
        this.addInteraction(this.createPointerMoveInteraction());
        this.addInteraction(this.createWheelInteraction());
        this.addInteraction(this.createPressInteraction());
        this.addInteraction(this.createEnterLeaveInteraction());
        this.addInteraction(this.createContextMenuSuppressor());
        this.addInteraction(this.createMiddleButtonSuppressor());
    }

    /** Keys whose browser default is to scroll the page (see `options.preventScrollKeys`), by `KeyboardEvent.key`. */
    static PageScrollKeys: Set<string> = new Set([
        "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Spacebar", "PageUp", "PageDown", "Home", "End",
    ]);

    /**
     * Builds the keyboard interaction: `onKeyDown`/`onKeyUp` on {@link keyboardTarget} (looked up at each key event).
     * Key-down first stops page scrolling for scroll keys when `options.preventScrollKeys` applies (see
     * {@link preventPageScrollForKey}).
     */
    createKeyboardInteraction(): AKeyboardInteraction {
        return AKeyboardInteraction.Create(this.keyboardTarget,
            (event: AInteractionEvent, interaction: AKeyboardInteraction) => {
                this.preventPageScrollForKey(event);
                this.onKeyDown(event, interaction);
            },
            (event: AInteractionEvent, interaction: AKeyboardInteraction) => this.onKeyUp(event, interaction));
    }

    /**
     * Calls `preventDefault()` on a key-down so it doesn't scroll the page, if all of these hold:
     * `options.preventScrollKeys` is on; the key is in {@link PageScrollKeys}; Ctrl, Cmd and Alt are up; the key wasn't
     * typed into a text field; and the pointer is over this mode's window ({@link pointerIsOverElement}). The app's key
     * dispatcher passes the prevention on to the original document event.
     * @param event the key-down event (its `DOMEvent` is the dispatcher's copy, which carries `originalEvent`)
     */
    preventPageScrollForKey(event: AInteractionEvent): void {
        if (!this.options?.preventScrollKeys) return;
        const keyEvent = event?.DOMEvent as KeyboardEvent | undefined;
        if (!keyEvent || keyEvent.type !== "keydown") return;
        if (keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey) return;
        if (!ASceneInteractionMode.PageScrollKeys.has(keyEvent.key)) return;
        const original: Event = (keyEvent as any).originalEvent ?? keyEvent;
        if (ASceneInteractionMode.IsEditableTarget(original.target)) return;
        if (!this.pointerIsOverElement()) return;
        keyEvent.preventDefault();
    }

    /** Whether `target` is somewhere the user types: an `<input>`, `<textarea>`, `<select>` or editable element. */
    static IsEditableTarget(target: EventTarget | null | undefined): boolean {
        const el = target as HTMLElement | null | undefined;
        if (!el || typeof el.tagName !== "string") return false;
        const tag = el.tagName.toUpperCase();
        return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable === true;
    }

    /**
     * Whether the pointer is over this mode's element now: from pointer enter/leave if one has been seen since the mode
     * was activated, otherwise from the element's `:hover` state. False if neither is known, so the page keeps its
     * default behavior when in doubt.
     */
    pointerIsOverElement(): boolean {
        if (this._pointerInside !== undefined) return this._pointerInside;
        try {
            return !!this.domElement?.matches?.(":hover");
        } catch (e) {
            return false;
        }
    }

    /** Builds the pointer-move interaction: updates hover (see {@link updateHover}), then calls `onMouseMove`. */
    createPointerMoveInteraction(): ADOMPointerMoveInteraction {
        return ADOMPointerMoveInteraction.Create(this.domElement, (event: AInteractionEvent, interaction?: ADOMPointerMoveInteraction) => {
            this.updateHover(event);
            this.onMouseMove(event, interaction);
        });
    }

    /**
     * Builds the wheel interaction (it prevents page scrolling and page zoom): a Ctrl+wheel event goes to `onPinch` if
     * the mode defines it, everything else to `onWheelMove`.
     */
    createWheelInteraction(): AWheelInteraction {
        return AWheelInteraction.Create(this.domElement, (event: AInteractionEvent, interaction?: AWheelInteraction) => {
            if (event.ctrlKey && this.definesInteractionCallback('onPinch')) {
                const max = ASceneInteractionMode.PinchMaxDeltaPixels;
                const dy = Math.max(-max, Math.min(max, event.wheelDelta.y));
                this.onPinch(event, Math.exp(-dy * ASceneInteractionMode.PinchSensitivity));
                return;
            }
            this.onWheelMove(event, interaction);
        });
    }

    /**
     * Builds the press interaction: one {@link ADragInteraction} for every press, whose router ({@link routePress})
     * picks the drag, click and double-click callbacks at each press.
     */
    createPressInteraction(): ADragInteraction {
        const drag = ADragInteraction.Create(this.domElement, this.onDragStart, this.onDragMove, this.onDragEnd);
        drag.dragRouter = (event, interaction) => this.routePress(event, interaction);
        return drag;
    }

    /**
     * Builds the pointer enter/leave interaction (`onPointerEnter`, `onPointerLeave`, and `onHoverExit` on leaving).
     * A leave during a press waits for the press to end. Browsers already hold `pointerleave` back while a drag has
     * the pointer captured, so this is a safety net; the `lostpointercapture` listener delivers a held leave for drags
     * that don't go through {@link routePress}.
     */
    createEnterLeaveInteraction(): AInteraction {
        const interaction = new AInteraction(this.domElement);
        interaction.addDOMEventListener(PointerEvents.POINTER_ENTER, (event: AInteractionEvent) => this.handlePointerEnter(event));
        interaction.addDOMEventListener(PointerEvents.POINTER_LEAVE, (event: AInteractionEvent) => this.handlePointerLeave(event));
        interaction.addDOMEventListener(PointerEvents.LOST_POINTER_CAPTURE, () => {
            // Runs before the drag interaction's own handler may have finished; check once the current task is done.
            Promise.resolve().then(() => this.deliverPendingLeave());
        });
        return interaction;
    }

    /** Builds the interaction that blocks the browser's context menu (right clicks come from the press interaction). */
    createContextMenuSuppressor(): AInteraction {
        return ARightClickInteraction.CreateContextMenuSuppressor(this.domElement);
    }

    /** @deprecated Use {@link createMiddleButtonSuppressor}. */
    _createMiddleButtonSuppressor(): AInteraction {
        return this.createMiddleButtonSuppressor();
    }

    /**
     * Builds an interaction that blocks the browser's middle-button actions (autoscroll on `mousedown`, paste or
     * open-in-new-tab on `auxclick`) while {@link handlesMiddleButton} is true. It checks at each event, so it follows
     * changes to the callbacks and `options.dragButtons`.
     */
    createMiddleButtonSuppressor(): AInteraction {
        const suppressor = new AInteraction(this.domElement);
        const block = (event: AInteractionEvent) => {
            if (event.button === MouseButton.Middle && this.handlesMiddleButton) {
                event.preventDefault();
            }
        };
        suppressor.addDOMEventListener("mousedown", block);
        suppressor.addDOMEventListener("auxclick", block);
        return suppressor;
    }

    // ── Enter/leave and hover ──────────────────────────────────────────────────────────────────────────────────

    /** Whether any of this mode's press/drag interactions has a press in progress. */
    get isPressInProgress(): boolean {
        return this.interactions.some(i => i instanceof ADragInteractionBase && i.isDragging);
    }

    /** Whether hover picking runs: the mode defines `onHoverEnter` or `onHoverExit`. */
    get tracksHover(): boolean {
        return this.definesInteractionCallback('onHoverEnter') || this.definesInteractionCallback('onHoverExit');
    }

    /** The node the pointer is over, as of the last hover update (only tracked while {@link tracksHover}). */
    get hoveredNode(): ANodeModel | undefined {
        return this._hoveredNode;
    }

    /**
     * Picks the node under the pointer and fires `onHoverExit` for the old node and `onHoverEnter` for the new one if
     * it changed. Does nothing unless {@link tracksHover}, or while a press is in progress with the pointer outside the
     * element (a captured drag), so hover can't end in the middle of a drag.
     */
    updateHover(event: AInteractionEvent): void {
        if (!this.tracksHover) return;
        if (this.isPressInProgress && !ASceneInteractionMode.EventIsInsideElement(event)) return;
        const node = this.owner.getNodeModelAtCursor(event);
        if (node === this._hoveredNode) return;
        const old = this._hoveredNode;
        this._hoveredNode = node;
        if (old) this.onHoverExit(old, event);
        if (node) this.onHoverEnter(node, event);
    }

    /** Whether `event`'s cursor is inside the element (`ndcCursor` within [-1, 1]); true if unknown. */
    static EventIsInsideElement(event: AInteractionEvent): boolean {
        const ndc = event.ndcCursor;
        if (!ndc || !isFinite(ndc.x) || !isFinite(ndc.y)) return true;
        return Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1;
    }

    /** Handles `pointerenter`: cancels a held-back leave, or fires `onPointerEnter` if the pointer was outside. */
    handlePointerEnter(event: AInteractionEvent): void {
        if (this._pendingLeave) {
            // The pointer left during a press and came back before it ended: as far as the mode knows, it never left.
            this._pendingLeave = undefined;
            this._pointerInside = true;
            return;
        }
        if (this._pointerInside === true) return;
        this._pointerInside = true;
        this.onPointerEnter(event);
    }

    /** Handles `pointerleave`: delivers the leave now, or holds it until the press in progress ends. */
    handlePointerLeave(event: AInteractionEvent): void {
        if (this._pointerInside === false) return;
        if (this.isPressInProgress) {
            this._pendingLeave = event;
            return;
        }
        this._deliverLeave(event);
    }

    /** Delivers a held-back leave if there is one and no press is in progress. */
    deliverPendingLeave(): void {
        if (this._pendingLeave && !this.isPressInProgress) {
            this._deliverLeave(this._pendingLeave);
        }
    }

    /** Fires any held-back click, then `onHoverExit` for the hovered node, then `onPointerLeave`. */
    protected _deliverLeave(event: AInteractionEvent): void {
        this._pendingLeave = undefined;
        this._pointerInside = false;
        this.flushPendingClick();
        const hovered = this._hoveredNode;
        this._hoveredNode = undefined;
        if (hovered) this.onHoverExit(hovered, event);
        this.onPointerLeave(event);
    }

    // ── Clicks and double-clicks ───────────────────────────────────────────────────────────────────────────────

    /** Fires a click held back by `delayClickForDoubleClick` now, if there is one. */
    flushPendingClick(): void {
        const pending = this._pendingClick;
        if (!pending) return;
        this._pendingClick = undefined;
        clearTimeout(pending.timer);
        pending.fire();
    }

    /** Drops a held-back click without firing it. */
    protected _dropPendingClick(): void {
        if (this._pendingClick) {
            clearTimeout(this._pendingClick.timer);
            this._pendingClick = undefined;
        }
    }

    /**
     * Delivers a click for `button` (called by the press interaction on a release within the slop, or after a drag
     * when `clickAfterDrag`). Remembers a within-slop click as a possible first half of a double-click, and holds the
     * click back if `delayClickForDoubleClick` applies.
     */
    protected _deliverClick(button: MouseButton, click: ADragInteractionCallback, event: AInteractionEvent,
                            interaction: ADragInteraction): void {
        const doubleClicks = this.definesInteractionCallback('onDoubleClick');
        // Only a release that stayed within the slop can start a double-click (not a drag that still clicks).
        this._lastClick = (doubleClicks && !interaction.exceededClickSlop)
            ? {button, time: ASceneInteractionMode.Now(), position: event.cursorPosition?.clone() ?? null}
            : undefined;
        if (doubleClicks && this.options.delayClickForDoubleClick && !interaction.exceededClickSlop) {
            const fire = () => click(event, interaction);
            const timer = setTimeout(() => {
                this._pendingClick = undefined;
                fire();
            }, this.options.doubleClickMs);
            this._pendingClick = {timer, fire};
            return;
        }
        click(event, interaction);
    }

    /** Whether a press of `button` at `event` completes a double-click with the last click. */
    protected _isDoubleClickPress(button: MouseButton | undefined, event: AInteractionEvent): boolean {
        const last = this._lastClick;
        if (!last || button === undefined || last.button !== button || !this.definesInteractionCallback('onDoubleClick')) {
            return false;
        }
        if (ASceneInteractionMode.Now() - last.time > this.options.doubleClickMs) return false;
        const p = event.cursorPosition;
        const distance = (p && last.position) ? p.minus(last.position).L2() : 0;
        return distance <= this.options.doubleClickSlopPixels;
    }

    // ── Activation ─────────────────────────────────────────────────────────────────────────────────────────────

    /** Forgets where the pointer was, then activates the mode. */
    activate(): void {
        this._pointerInside = undefined;
        super.activate();
    }

    /**
     * Fires `onHoverExit` for the hovered node (with no event), drops any held-back click and leave and the
     * double-click history, then deactivates the mode.
     */
    deactivate(): void {
        this._dropPendingClick();
        this._lastClick = undefined;
        this._pendingLeave = undefined;
        const hovered = this._hoveredNode;
        this._hoveredNode = undefined;
        if (hovered) this.onHoverExit(hovered, undefined);
        super.deactivate();
        this._pointerInside = undefined;
    }

    /** Whether this mode handles the middle button: it defines any `onMiddle*` callback, or `dragButtons` has `Middle`. */
    get handlesMiddleButton(): boolean {
        return this.definesInteractionCallback('onMiddleClick') ||
            MiddleDragCallbackNames.some(name => this.definesInteractionCallback(name)) ||
            this.options.dragButtons.includes(MouseButton.Middle);
    }

    /**
     * The button a press is routed as: `event.button`, except that a Ctrl+left press counts as `Right` when
     * {@link ASceneInteractionMode.TreatCtrlClickAsRightClick} is true (macOS).
     */
    pressButton(event: AInteractionEvent): MouseButton | undefined {
        const button = event.button;
        if (button === MouseButton.Left && event.ctrlKey && ASceneInteractionMode.TreatCtrlClickAsRightClick) {
            return MouseButton.Right;
        }
        return button;
    }

    /**
     * The drag router for this mode's drag interaction: decides, at each press, which drag callbacks and which click
     * callback the press gets (see the class docs for the rules). It also sets the interaction's `routedButton` and
     * copies `options.clickSlopPixels` onto it, so `interaction.exceededClickSlop` uses the mode's slop. It also detects
     * double-clicks (see the class docs). Returns `null` (ignore the press) only for a button with neither drag nor
     * click callbacks, e.g. Back/Forward when they aren't in `dragButtons`.
     */
    routePress(event: AInteractionEvent, interaction: ADragInteractionBase): ADragPressRoute | null {
        const button = this.pressButton(event);
        interaction.routedButton = button;
        interaction.clickSlopPixels = this.options.clickSlopPixels;

        // A double-click's second press: no click on its release, and onDoubleClick before its drag start. Any other
        // press first delivers a click that was being held back, so callbacks stay in order.
        const isDouble = this._isDoubleClickPress(button, event);
        if (isDouble) {
            this._dropPendingClick();
            this._lastClick = undefined;
            interaction.doubleClickPress = true;
        } else {
            this.flushPendingClick();
        }

        let route: ADragPressRoute = {};
        let hasDrag = true;
        if (button === MouseButton.Right && RightDragCallbackNames.some(name => this.definesInteractionCallback(name))) {
            route = {start: this.onRightDragStart, move: this.onRightDragMove, end: this.onRightDragEnd};
        } else if (button === MouseButton.Middle && MiddleDragCallbackNames.some(name => this.definesInteractionCallback(name))) {
            route = {start: this.onMiddleDragStart, move: this.onMiddleDragMove, end: this.onMiddleDragEnd};
        } else if (button !== undefined && this.options.dragButtons.includes(button)) {
            route = {start: this.onDragStart, move: this.onDragMove, end: this.onDragEnd};
        } else {
            hasDrag = false;
        }

        let click: ADragInteractionCallback | undefined;
        switch (button) {
            case MouseButton.Left: click = this.onClick; break;
            case MouseButton.Right: click = this.onRightClick; break;
            case MouseButton.Middle: click = this.onMiddleClick; break;
        }
        if (!hasDrag && !click && !isDouble) {
            return null;
        }
        if (isDouble) {
            route.press = (e, i) => this.onDoubleClick(e, i);
        } else if (click && button !== undefined) {
            const clickCallback = click;
            route.click = (e, i) => this._deliverClick(button, clickCallback, e, i);
            route.clickAfterDrag = (button === MouseButton.Left) && !this.options.suppressClickAfterDrag;
        }
        // Once the press is over, deliver a pointer-leave that arrived during it.
        route.after = () => this.deliverPendingLeave();
        return route;
    }

    /** Returns the mouse movement (`movementX`, `movementY`) in pixels since the last mouse event, as a `Vec2`. */
    static GetMouseEventMovement(event:AInteractionEvent){
        let webEvent = (event.DOMEvent as MouseEvent);
        // @ts-ignore
        const movementX = webEvent.movementX || webEvent.mozMovementX || webEvent.webkitMovementX || 0;
        // @ts-ignore
        const movementY = webEvent.movementY || webEvent.mozMovementY || webEvent.webkitMovementY || 0;
        return V2(movementX, movementY);
    }



    /** The scene controller this mode belongs to (same as `owner`). */
    get sceneController(): ASceneController{
        return this.owner;
    }

    /**
     * Whether this mode really handles callback `name`, as opposed to inheriting `ASceneInteractionMode`'s
     * do-nothing default. True if the callback was passed in a callbacks object (to the constructor or
     * `createNewInteractionMode`), or if a subclass overrides the method.
     *
     * Every callback is always *present* on a mode (the base class defines a no-op for each), so this is the way to
     * ask whether the scene asked for it, e.g. to decide whether right-button drags should go to a right-drag
     * handler.
     * @param name the callback to check
     */
    definesInteractionCallback(name: InteractionModeCallbackName): boolean {
        if (this._providedInteractionCallbacks.has(name)) {
            return true;
        }
        // The constructor binds each method onto the instance, so look past the instance's own (bound) copy to the
        // method its class provides, and compare that with this base class's default.
        const classMethod = (Object.getPrototypeOf(this) as any)[name];
        const baseMethod = (ASceneInteractionMode.prototype as any)[name];
        return typeof classMethod === "function" && classMethod !== baseMethod;
    }

    /**
     * This mode's class's own label (see `GetClassLabel`). Used as the mode's default name, which is the key
     * `AInteractionModeMap` stores it under -- so it must never be an ancestor's label, or several modes
     * would share one name and overwrite each other.
     */
    get serializationLabel(): string {
        return GetClassLabel(this.constructor, true);
    }

    /**
     * The scene's camera model (a node in the scene, 2D or 3D). Its wrapped `ACamera` is `camera`.
     */
    get cameraModel(): CameraModelInterface & ANodeModel {
        return this.owner.cameraModel;
    }

    /** The `ACamera` wrapped by `cameraModel` (projection, and pose math for 3D cameras). */
    get camera(): ACamera {
        return this.cameraModel.camera;
    }

    /** Returns the node views under the cursor. See {@link ASceneController.getNodeViewAtCursor}. */
    getNodeAtCursor(event: AInteractionEvent, firstPickOnly: boolean = true): HitList {
        return this.owner.getNodeViewAtCursor(event, firstPickOnly);
    }

    /** Returns the frontmost pickable node model under the cursor, or `undefined`. */
    getNodeModelAtCursor(event: AInteractionEvent): ANodeModel | undefined {
        return this.owner.getNodeModelAtCursor(event);
    }

    /**
     * What this mode's keyboard interaction listens to: the owner controller's private `keyboardEventTarget`, into
     * which the app state re-dispatches the key presses meant for that window (the window under the pointer; see
     * `AppState`'s keyboard dispatcher). Falls back to the document if the owner has none (e.g. a test double).
     * `getKeyDownState()` works as before, since each mode keeps its own `AKeyboardInteraction`.
     */
    get keyboardTarget(): EventTarget {
        return (this.owner as any)?.keyboardEventTarget ?? this.domElement.ownerDocument;
    }

    /** The DOM element this mode listens to: the owner's render window container. */
    // domElement!: HTMLElement;
    get domElement():HTMLElement{
        return this.owner._renderWindow.container;
    }



    /** Sets the owner and creates the input interactions (`setupInteractions`). */
    init(owner: ASceneController, ...args: any[]) {
        this._owner = owner;
        this.setupInteractions();
    }



    /**
     * Creates an instance of this class for `owner` in one call (instead of `new` followed by `init`).
     * @returns the new interaction mode
     */
    static Create(owner: ASceneController, ...args: any[]) {
        let controls = new this();
        controls.init(owner);
        return controls;
    }

}




