import {
    AInteraction,
    AInteractionEvent,
    AInteractionEventListener,
    MouseButton,
    MouseButtonBit,
    PointerEvents,
} from "./AInteraction";
import {CallbackType} from "../basictypes";
import {V2, Vec2} from "../math/linalg/2D/Vec2";


/** Callback for drag start/move/end: receives the wrapped event and the drag interaction. */
export type ADragInteractionCallback = (event:AInteractionEvent, interaction:ADragInteraction)=>any;
// export type ADragSelectionCallback = (interaction:ADragInteraction, currentModelData:GenericDict, event?:any)=>any;

/** An object that provides drag start/move/end callbacks. */
export interface HasDragInteraction{
    dragStartCallback(event:AInteractionEvent, interaction?:ADragInteraction):void;
    dragMoveCallback(event:AInteractionEvent, interaction?:ADragInteraction):void
    dragEndCallback(event:AInteractionEvent, interaction?:ADragInteraction):void
}

/**
 * What one press does, decided when the press happens (see {@link ADragInteractionBase.dragRouter}). Every field is
 * optional: a route with no drag callbacks still tracks the press so that its click can fire, and a route with no
 * `click` only drags.
 */
export interface ADragPressRoute{
    /**
     * Called on the press, before `start` (interaction modes fire `onDoubleClick` here). If it switches the
     * interaction off (e.g. by changing modes), the press is abandoned and `start` is not called.
     */
    press?:ADragInteractionCallback;
    /** Called on the press. */
    start?:ADragInteractionCallback;
    /** Called on each move while the button is held. */
    move?:ADragInteractionCallback;
    /** Called once when the press ends (release or cancel). */
    end?:ADragInteractionCallback;
    /**
     * Called after `end` on a release (not a cancel) if the pointer never moved more than `clickSlopPixels` from where
     * it was pressed, or always if `clickAfterDrag` is true.
     */
    click?:ADragInteractionCallback;
    /** If true, `click` fires on release even after the pointer moved past the slop. Default false. */
    clickAfterDrag?:boolean;
    /**
     * Called last, after `end` and any `click`, however the press ended (release, cancel, or a missed release), but
     * not when the interaction is switched off mid-press. Interaction modes use it to deliver a pointer-leave that
     * arrived during the press.
     */
    after?:ADragInteractionCallback;
}

/**
 * Decides, at each press, what that press does. Return a route, or `null` to ignore the press entirely (no
 * tracking, no capture, no callbacks).
 */
export type ADragRouter = (event:AInteractionEvent, interaction:ADragInteractionBase)=>ADragPressRoute|null;

/** Reads `pointerId` from a raw DOM event; `undefined` for events that aren't pointer events (e.g. in tests). */
function PointerIdOfDOMEvent(event:any):number|undefined{
    const id = event?.pointerId;
    return (typeof id === "number") ? id : undefined;
}

/**
 * Base class for pointer-drag interactions.
 *
 * **Lifecycle.** On pointer-down it starts a drag: it records where and with which button the drag started,
 * captures the pointer, attaches the move/end listeners, and calls the start callback. Each pointer-move then
 * updates the drag's movement fields and calls the move callback. The drag ends, calling the end callback once, on
 * whichever comes first:
 * - pointer-up;
 * - a pointer-move in which the button that started the drag is no longer held (see "Buttons" below);
 * - `pointercancel` (the browser took the pointer away, e.g. for a touch scroll or a system dialog);
 * - `lostpointercapture` (the element lost the pointer for any other reason).
 *
 * Pointer-down, pointer-move and pointer-up have their default actions prevented.
 *
 * **Pointer capture.** While a drag is in progress, the pointer is captured to `element` (when the element and
 * event support it), so moves and the release keep arriving even when the pointer leaves the element. Without
 * this, releasing outside the canvas used to leave the drag running.
 *
 * **Buttons.** The first button pressed owns the drag (`dragButton`). Pressing more buttons mid-drag does not
 * start another drag; browsers report those presses as pointer-moves, not pointer-downs. The drag ends when the
 * owning button is released, even if other buttons are still held. Events from other pointers (a second finger
 * or a pen) are ignored until the drag ends.
 *
 * **Movement.** `dragStartPosition`, `dragDelta`, `dragTotal` and `exceededClickSlop` are in pixels, measured
 * from `event.cursorPosition`, and are up to date when each callback runs.
 *
 * **Routing and clicks (optional).** If `dragRouter` is set, it is called on every press and returns the callbacks
 * for that press (an {@link ADragPressRoute}), or `null` to ignore the press. The route is kept until the press
 * ends, so changing the router or its inputs mid-drag affects only the next press. A route can include a `click`
 * callback, which fires after the end callback on a release (not on a cancel or a missed release) if the pointer
 * stayed within `clickSlopPixels`, a `press` callback that runs before the start callback, and an `after` callback
 * that runs once the press is over. Interaction modes use this to send each button to its own handlers and to tell
 * clicks from drags (see `ASceneInteractionMode`). Without a router every press uses the start/move/end callbacks
 * set with `setDragStartCallback` and friends, and no click is synthesized.
 *
 * See {@link ADragInteraction} for the usual factory.
 */
export class ADragInteractionBase extends AInteraction{
    /** Default for {@link clickSlopPixels}. */
    static DefaultClickSlopPixels = 3;

    public _dragCallbacks:{[name:string]:CallbackType}={};
    public _dragSetCallback!:CallbackType|null;
    public _mouseDownEventListener!:AInteractionEventListener;
    public _mouseMoveEventListener!:AInteractionEventListener;
    public _mouseUpEventListener!:AInteractionEventListener;
    /** Listener for `pointercancel`, attached only while a drag is in progress. */
    public _pointerCancelEventListener!:AInteractionEventListener;
    /** Listener for `lostpointercapture`, attached only while a drag is in progress. */
    public _lostCaptureEventListener!:AInteractionEventListener;
    /** The pointer-down event that started the current (or most recent) drag. */
    public dragStartEvent!:AInteractionEvent;
    /** True from the start of a drag until it ends. */
    public isDragging:boolean=false;

    /** The button that started the current (or most recent) drag; `undefined` if the start event had no button. */
    public dragButton:MouseButton|undefined=undefined;
    /** Cursor position (pixels, see `AInteractionEvent.cursorPosition`) where the drag started; `null` if unknown. */
    public dragStartPosition:Vec2|null=null;
    /** Pixel movement since the previous drag event (zero at drag start). */
    public dragDelta:Vec2=V2(0,0);
    /** Pixel movement since the drag started (zero at drag start). */
    public dragTotal:Vec2=V2(0,0);
    /** How far (pixels) the pointer may move from `dragStartPosition` before `exceededClickSlop` becomes true. */
    public clickSlopPixels:number=ADragInteractionBase.DefaultClickSlopPixels;
    /**
     * Whether the pointer has moved more than `clickSlopPixels` from where the drag started at any point during this
     * drag. Once true it stays true until the next drag starts. Drag code can use it to ignore the small wobble of a
     * click.
     */
    public exceededClickSlop:boolean=false;

    /**
     * Optional per-press router (see the class docs). When set, each press uses the route it returns instead of the
     * callbacks set with `setDragStartCallback`/`setDragMoveCallback`/`setDragEndCallback`.
     */
    public dragRouter:ADragRouter|undefined=undefined;
    /**
     * The button the current (or most recent) press was routed as. It starts as the physical button (`event.button`)
     * and the router may change it: interaction modes route a Ctrl+left press on macOS as `MouseButton.Right`. Unlike
     * `dragButton`, which always records the physical button (it decides when the drag's button was released), this
     * is the button that decided which callbacks run.
     */
    public routedButton:MouseButton|undefined=undefined;
    /**
     * True if the current (or most recent) press was the second press of a double-click. Interaction modes set it in
     * their router (before `onDoubleClick` and the drag start), so drag callbacks can tell such a press apart, e.g. to
     * skip grabbing what the double-click just changed. Reset to false at every press.
     */
    public doubleClickPress:boolean=false;
    /** The route chosen for the current press; `null` when there is no router (the set callbacks are used). */
    protected _activeRoute:ADragPressRoute|null=null;

    /** The `pointerId` of the pointer that owns the current drag; `undefined` if unknown (e.g. synthetic events). */
    protected _dragPointerId:number|undefined=undefined;
    /** Cursor position at the previous drag event, used to compute `dragDelta`. */
    protected _lastDragPosition:Vec2|null=null;

    /** A cursor position stored in `interactionState` under `"CURSOR_START_POSITION"`. Not set automatically -- your callbacks can set and read it. */
    get cursorStartPosition():Vec2{
        return this.getInteractionState("CURSOR_START_POSITION") as Vec2
    }
    set cursorStartPosition(value:Vec2|undefined){
        this.setInteractionState("CURSOR_START_POSITION", value);
    }

    /** The `ndcCursor` at drag start; set automatically by the wrapped start callback (see `setDragStartCallback`). */
    get _cursorStartNDCPosition(){
        return this.getInteractionState("_CURSOR_START_NDC_POSITION")
    }
    set _cursorStartNDCPosition(value:Vec2|null){
        this.setInteractionState("_CURSOR_START_NDC_POSITION", value);
    }


    /** Removes all listeners and clears `interactionState`. */
    dispose(){
        this._abandonDrag();
        this._removeDragListeners();
        this.clearInteractionState();
        super.dispose();
    }

    /**
     * Rebuilds the drag listeners and attaches the pointer-down listener (the others are attached when a drag
     * starts). A drag that was in progress is abandoned without calling the end callback.
     */
    activate(){
        this._abandonDrag();
        this._removeDragListeners();
        this._addDragListeners();
        this._mouseDownEventListener.addListener();
        this.active = true;
    }

    /**
     * Clears `interactionState` and detaches listeners. A drag in progress is abandoned *without* calling the end
     * callback (as before), but its pointer capture is released and `isDragging` is reset, so the next press starts
     * a new drag normally.
     */
    deactivate(){
        this._abandonDrag();
        this.clearInteractionState();
        super.deactivate();
    }

    /**
     * Sets the drag-start callback. It is wrapped so that `_cursorStartNDCPosition` is recorded before
     * `dragStartCallback(event, interaction)` runs; omit it to only record the start position. If the interaction
     * is active, its listeners are rebuilt.
     */
    setDragStartCallback(dragStartCallback?:CallbackType){
        if(this._dragCallbacks===undefined){
            this._dragCallbacks = {};
        }

        this._dragCallbacks['start'] = (event:AInteractionEvent, interaction:ADragInteraction, ...args:any[])=>{
            interaction._cursorStartNDCPosition = event.ndcCursor;
            return dragStartCallback ? dragStartCallback(event, interaction, ...args) : undefined;
        };
        if(this.active){this._updateDragListeners();}
    }

    /** Returns the (wrapped) drag-start callback. */
    getDragStartCallback(){return this._dragCallbacks['start'];}
    /** Calls the drag-start callback with `(event, this)`. */
    callDragStartCallback(event:any){
        return this._dragCallbacks['start'](event, this)
    }

    /** Sets the drag-move callback, called as `(event, interaction)`; omit it to use a no-op. If the interaction is active, its listeners are rebuilt. */
    setDragMoveCallback(dragMoveCallback?:CallbackType){
        if(this._dragCallbacks===undefined){
            this._dragCallbacks = {};
        }
        this._dragCallbacks['move'] = dragMoveCallback ?? ((event:Event)=>{});
        if(this.active){this._updateDragListeners();}
    }
    /** Returns the drag-move callback. */
    getDragMoveCallback(){return this._dragCallbacks['move'];}
    /** Calls the drag-move callback with `(event, this)`. */
    callDragMoveCallback(event:any){
        return this._dragCallbacks['move'](event, this)
    }

    /** Sets the drag-end callback, called as `(event, interaction)`; omit it to use a no-op. If the interaction is active, its listeners are rebuilt. */
    setDragEndCallback(dragEndCallback?:CallbackType){
        if(this._dragCallbacks===undefined){
            this._dragCallbacks = {};
        }
        if(dragEndCallback) {
            this._dragCallbacks['end'] = dragEndCallback;
        }else{
            this._dragCallbacks['end'] = (event:Event)=>{};
        }
        if(this.active){this._updateDragListeners();}
    }
    /** Returns the drag-end callback. */
    getDragEndCallback(){return this._dragCallbacks['end'];}
    /** Calls the drag-end callback with `(event, this)`. */
    callDragEndCallback(event:any){
        return this._dragCallbacks['end'](event, this)
    }

    /**
     * Removes and re-creates the drag listeners (used after a callback changes). If the interaction is active, the
     * new pointer-down listener is attached, so drags keep working. A drag in progress is abandoned.
     */
    _updateDragListeners(){
        this._abandonDrag();
        this._removeDragListeners();
        this._addDragListeners();
        if(this.active && this._mouseDownEventListener){
            this._mouseDownEventListener.addListener();
        }
    }
    _removeDragListeners(){
        this.clearEventListeners();
    }

    /**
     * Whether `event` comes from the pointer that owns the current drag. Events without a `pointerId` (e.g.
     * synthetic events in tests), or a drag whose start had none, are treated as coming from the same pointer.
     */
    _isFromDragPointer(event:AInteractionEvent):boolean{
        const id = PointerIdOfDOMEvent(event.DOMEvent);
        return (id === undefined || this._dragPointerId === undefined || id === this._dragPointerId);
    }

    /**
     * Whether the button that started the drag is no longer held, according to `event.buttons`. Browsers report
     * releasing one of several held buttons as a pointer-move, not a pointer-up, so this is how a drag notices
     * that its own button was released. Returns false if the drag's button is unknown or the event has no
     * `buttons` field.
     */
    _dragButtonWasReleased(event:AInteractionEvent):boolean{
        const bit = MouseButtonBit(this.dragButton);
        if(bit===0 || typeof (event.DOMEvent as any)?.buttons !== "number"){
            return false;
        }
        return (event.buttons & bit) === 0;
    }

    /** Records the start of a drag: button, pointer, start position, and zeroed movement fields. */
    _beginDragTracking(event:AInteractionEvent){
        this.dragButton = event.button;
        this._dragPointerId = PointerIdOfDOMEvent(event.DOMEvent);
        const p = event.cursorPosition;
        this.dragStartPosition = p ? p.clone() : null;
        this._lastDragPosition = p ? p.clone() : null;
        this.dragDelta = V2(0,0);
        this.dragTotal = V2(0,0);
        this.exceededClickSlop = false;
    }

    /**
     * Updates `dragDelta`, `dragTotal` and `exceededClickSlop` from `event`'s cursor position. If either position is
     * unknown, `dragDelta` becomes zero and `dragTotal` is left as it was.
     */
    _updateDragTracking(event:AInteractionEvent){
        const p = event.cursorPosition;
        if(!p || !this.dragStartPosition || !this._lastDragPosition){
            this.dragDelta = V2(0,0);
            return;
        }
        this.dragDelta = p.minus(this._lastDragPosition);
        this.dragTotal = p.minus(this.dragStartPosition);
        this._lastDragPosition = p.clone();
        if(this.dragTotal.L2() > this.clickSlopPixels){
            this.exceededClickSlop = true;
        }
    }

    /** Captures the drag's pointer to `element`, if both support it. Failures (e.g. a synthetic event) are ignored. */
    _capturePointer(){
        const element = this.element as any;
        if(this._dragPointerId === undefined || typeof element?.setPointerCapture !== "function"){
            return;
        }
        try{
            element.setPointerCapture(this._dragPointerId);
        }catch(e){
            // The pointer is no longer active (or the event was synthetic). The drag still works without capture.
        }
    }

    /** Releases the drag's pointer capture, if `element` holds it. */
    _releasePointer(){
        const element = this.element as any;
        if(this._dragPointerId === undefined || typeof element?.hasPointerCapture !== "function"){
            return;
        }
        try{
            if(element.hasPointerCapture(this._dragPointerId)){
                element.releasePointerCapture(this._dragPointerId);
            }
        }catch(e){
            // Nothing to release.
        }
    }

    /** Attaches the listeners that are only needed while a drag is in progress. */
    _attachActiveDragListeners(){
        this._mouseMoveEventListener.addListener();
        this._mouseUpEventListener.addListener();
        this._pointerCancelEventListener.addListener();
        this._lostCaptureEventListener.addListener();
    }

    /** Detaches the listeners attached by `_attachActiveDragListeners`. */
    _detachActiveDragListeners(){
        this._mouseMoveEventListener?.removeListener();
        this._mouseUpEventListener?.removeListener();
        this._pointerCancelEventListener?.removeListener();
        this._lostCaptureEventListener?.removeListener();
    }

    /**
     * Ends the current drag and calls the end callback with `event`. `isDragging` is still true while the callback
     * runs (as it always has been). The cleanup (detaching listeners, releasing capture, clearing `isDragging`)
     * runs even if the callback throws.
     *
     * If `released` is true (a real release, not a cancel or a missed release) and the press's route has a `click`
     * callback, the click fires afterward, when the pointer stayed within the slop or the route sets `clickAfterDrag`,
     * unless the end callback deactivated this interaction.
     * @param event the event that ended the drag
     * @param released whether the drag ended because its button was released
     */
    _endDrag(event:AInteractionEvent, released:boolean=false){
        const route = this._activeRoute;
        try{
            this._callRouteEnd(event);
        }finally{
            this.isDragging = false;
            this._detachActiveDragListeners();
            this._releasePointer();
        }
        // No click if the end callback switched the interaction off (e.g. by changing interaction modes).
        if(released && this.active && route?.click && (route.clickAfterDrag || !this.exceededClickSlop)){
            route.click(event, this as unknown as ADragInteraction);
        }
        route?.after?.(event, this as unknown as ADragInteraction);
    }

    /** Calls the active route's start callback, or the set start callback when there is no router. */
    _callRouteStart(event:AInteractionEvent){
        const route = this._activeRoute;
        if(!route){
            return this.callDragStartCallback(event);
        }
        this._cursorStartNDCPosition = event.ndcCursor;
        if(route.press){
            route.press(event, this as unknown as ADragInteraction);
            if(!this.isDragging){
                // The press callback switched this interaction off; the drag was abandoned.
                return undefined;
            }
        }
        return route.start?.(event, this as unknown as ADragInteraction);
    }

    /** Calls the active route's move callback, or the set move callback when there is no router. */
    _callRouteMove(event:AInteractionEvent){
        const route = this._activeRoute;
        return route ? route.move?.(event, this as unknown as ADragInteraction) : this.callDragMoveCallback(event);
    }

    /** Calls the active route's end callback, or the set end callback when there is no router. */
    _callRouteEnd(event:AInteractionEvent){
        const route = this._activeRoute;
        return route ? route.end?.(event, this as unknown as ADragInteraction) : this.callDragEndCallback(event);
    }

    /** Stops a drag in progress *without* calling the end callback (used when the interaction is switched off). */
    _abandonDrag(){
        if(!this.isDragging){
            return;
        }
        this.isDragging = false;
        this._detachActiveDragListeners();
        this._releasePointer();
    }

    /**
     * Creates the pointer-down listener, and the move/up/cancel/lost-capture listeners that are attached only while a
     * drag is in progress. None are attached here (`activate` attaches pointer-down).
     */
    _addDragListeners(){
        if(this._dragSetCallback===undefined){
            this._dragSetCallback=null;
        }
        if(this._dragSetCallback!==null){
            this._removeDragListeners();
        }
        const self = this;

        // Pointer-move during a drag: update the movement fields, end the drag if its button was released while
        // other buttons stay held, and otherwise call the move callback.
        function dragmovingcallback(event:AInteractionEvent) {
            if(!self.isDragging || !self._isFromDragPointer(event)){
                return;
            }
            event.preventDefault();
            self._updateDragTracking(event);
            if(self._dragButtonWasReleased(event)){
                self._endDrag(event, true);
                return;
            }
            self._callRouteMove(event);
        }
        self._mouseMoveEventListener = self.addDOMEventListener(PointerEvents.POINTER_MOVE, dragmovingcallback);

        // Pointer-up: the last held button was released. With capture this arrives even outside the element.
        function dragendcallback(event:AInteractionEvent) {
            if(!self.isDragging || !self._isFromDragPointer(event)){
                return;
            }
            event.preventDefault();
            self._updateDragTracking(event);
            self._endDrag(event, true);
        }
        self._mouseUpEventListener = self.addDOMEventListener(PointerEvents.POINTER_UP, dragendcallback);

        // Cancel / lost capture: the browser took the pointer away. End the drag where it last was; these events'
        // coordinates aren't reliable, so the movement fields are not updated.
        function dragcancelcallback(event:AInteractionEvent) {
            if(!self.isDragging || !self._isFromDragPointer(event)){
                return;
            }
            self._endDrag(event);
        }
        self._pointerCancelEventListener = self.addDOMEventListener(PointerEvents.POINTER_CANCEL, dragcancelcallback);

        // Engaging pointer lock releases capture, but the button is still held and moves keep arriving, so the drag
        // goes on. Any other loss of capture ends it.
        function lostcapturecallback(event:AInteractionEvent) {
            const doc = (self.element as any)?.ownerDocument ?? (typeof document !== "undefined" ? document : undefined);
            if(doc?.pointerLockElement){
                return;
            }
            dragcancelcallback(event);
        }
        self._lostCaptureEventListener = self.addDOMEventListener(PointerEvents.LOST_POINTER_CAPTURE, lostcapturecallback);

        // Pointer-down: start a drag.
        this._dragSetCallback = function(event:AInteractionEvent){
            event.preventDefault();
            if(self.onlyOnFirstIntersection && !event.onFirstIntersection){
                return;
            }
            if(self._shouldIgnoreEvent(event._event)){
                return;
            }
            if(self.isDragging){
                if(!self._isFromDragPointer(event)){
                    // Another pointer (a second finger, a pen) while this drag is in progress: ignore it.
                    return;
                }
                // The same pointer pressed again, so this drag's release was missed somehow. End the old drag before
                // starting the new one, so start and end callbacks stay paired. (No click: it wasn't a release.)
                self._endDrag(event, false);
            }
            // Choose this press's callbacks. The router may also change `routedButton` and `clickSlopPixels`.
            self.routedButton = event.button;
            self.doubleClickPress = false;
            if(self.dragRouter){
                const route = self.dragRouter(event, self);
                if(route === null){
                    self._activeRoute = null;
                    return;
                }
                self._activeRoute = route;
            }else{
                self._activeRoute = null;
            }
            // Set up state and listeners before calling the start callback, so a callback that switches modes
            // (deactivating this interaction) leaves nothing attached.
            self._beginDragTracking(event);
            self.dragStartEvent = event;
            self.isDragging = true;
            self._attachActiveDragListeners();
            self._capturePointer();
            self._callRouteStart(event);
        }

        if(this._dragSetCallback) {
            self._mouseDownEventListener = self.addEventListener(PointerEvents.POINTER_DOWN, this._dragSetCallback);
        }
    }
}

/** A pointer-drag interaction; create one with {@link ADragInteraction.Create}. */
export class ADragInteraction extends ADragInteractionBase{
    /**
     * Creates a drag interaction on `element` with the given callbacks. Add the result to an interaction mode
     * (e.g. with `addInteraction`) to activate it.
     *
     * @param element the DOM element to listen on (usually the render canvas)
     * Any callback may be `undefined`; a missing one does nothing.
     * @param dragStartCallback called on pointer-down (optional)
     * @param dragMoveCallback called on each pointer-move while dragging (optional)
     * @param dragEndCallback called when the drag ends: pointer-up, the drag's button released, or the pointer cancelled (optional)
     * @param handle optional name for the interaction; usually left out
     * @returns the new interaction
     */
    static Create(element:any,
                  dragStartCallback?:ADragInteractionCallback,
                  dragMoveCallback?:ADragInteractionCallback,
                  dragEndCallback?:ADragInteractionCallback,
                  handle?:string){
        const interaction = new this(element, undefined, handle);
        interaction.setDragStartCallback(dragStartCallback);
        interaction.setDragMoveCallback(dragMoveCallback);
        interaction.setDragEndCallback(dragEndCallback);
        interaction.bindMethods();
        //Finally, return the interaction
        return interaction;
    }
}
