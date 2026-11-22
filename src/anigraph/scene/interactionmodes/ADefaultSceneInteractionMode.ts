import {ADOMPointerMoveInteraction, AClickInteraction, AKeyboardInteraction, BasicInteractionModes} from "../../interaction";
import {ALabel} from "../../base";
import {ASceneInteractionMode} from "./ASceneInteractionMode";
import type {ASceneController} from "../ASceneController";

/**
 * The built-in **default interaction mode** of a scene controller (the mode named `BasicInteractionModes.default`,
 * `"default"`). `ASceneController.createDefaultInteractionMode()` returns one.
 *
 * A window falls back to it when the app's global interaction mode is one that window doesn't define (see
 * `AppState.setActiveInteractionMode`). It receives input (keys routed to its window, pointer moves and clicks on its
 * canvas) and does nothing with it: all of its callbacks are the base class's no-ops. Override
 * `createDefaultInteractionMode()` in a controller to give the window useful fallback behavior.
 *
 * It is hidden from the control panel's mode dropdown (`isGUISelectable = false`). It binds only the interactions that
 * don't change the browser's own behavior (keyboard, pointer move, click): the wheel, drag and right-click interactions
 * of a full {@link ASceneInteractionMode} call `preventDefault()`, which would stop the page from scrolling over the
 * canvas and hide the context menu while a window rests in this mode.
 */
@ALabel("ADefaultSceneInteractionMode")
export class ADefaultSceneInteractionMode extends ASceneInteractionMode {
    constructor(owner?: ASceneController) {
        super(BasicInteractionModes.default, owner);
        this.isGUISelectable = false;
    }

    /** Binds keyboard, pointer-move and click interactions only (see the class docs). */
    setupInteractions() {
        this.addInteraction(AKeyboardInteraction.Create(this.keyboardTarget, this.onKeyDown, this.onKeyUp));
        this.addInteraction(ADOMPointerMoveInteraction.Create(this.domElement, this.onMouseMove));
        this.addInteraction(AClickInteraction.Create(this.domElement, this.onClick));
    }

    /** Does nothing: the default mode has no time-based behavior. */
    timeUpdate(t: number, ...args: any[]) {
    }
}
