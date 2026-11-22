import {ADragInteractionBase} from "./ADragInteraction";
import {CallbackType} from "../basictypes";
import {AInteractionEvent} from "./AInteraction";


/**
 * A click that only counts if the pointer barely moves: `clickCallback` fires on release only if the cursor never
 * moved more than `dragAllowance` pixels from where it was pressed.
 *
 * @deprecated Interaction modes now do this themselves: `onClick`, `onRightClick` and `onMiddleClick` on an
 * `ASceneInteractionMode` only fire for presses that stay within the mode's `clickSlopPixels`. This class is kept
 * as a thin wrapper over the click synthesis in {@link ADragInteractionBase} (a router whose route only has a
 * `click`), for any code that still creates it directly.
 */
export class AStaticClickInteraction extends ADragInteractionBase{
    /** How far (in pixels) the cursor may move between press and release and still count as a click. Default 10. */
    get dragAllowance():number{return this.clickSlopPixels;}
    set dragAllowance(value:number){this.clickSlopPixels = value;}

    /**
     * Creates a static-click interaction on `element`.
     * @param element the DOM element to listen on
     * @param clickCallback called with the release event when the gesture counts as a click
     * @param handle optional name for the interaction
     */
    static Create(element:any,
                  clickCallback:CallbackType,
                  handle?:string){
        const interaction = new this(element, undefined, handle);
        interaction.clickSlopPixels = 10;
        interaction.dragRouter = ()=>({
            click:(event:AInteractionEvent)=>clickCallback(event),
        });
        // The router replaces the start/move/end callbacks; set no-ops so nothing breaks if the router is removed.
        interaction.setDragStartCallback();
        interaction.setDragMoveCallback();
        interaction.setDragEndCallback();
        interaction.bindMethods();
        return interaction;
    }

}
