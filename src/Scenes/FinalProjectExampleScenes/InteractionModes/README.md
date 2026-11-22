# InteractionModes

Interaction modes: sets of input callbacks (mouse, keyboard, wheel) of which one is active at a time. This scene defines four, in three different ways, and switches between them.

**What you see:** a paved square with three cat-face bots and a player. Press **1-4** to switch modes, or use the InteractionMode menu (which also has the built-in **Debug** camera):

| Key | Mode | What it does | How it's made |
|---|---|---|---|
| 1 | **Place** | A ring follows the cursor on the ground; click to place a bot there. | An object of callbacks passed to `createNewInteractionMode` (in the controller). |
| 2 | **Drag** | Drag a bot across the ground; scroll the wheel to turn the bot you dragged last. | A subclass of `ASceneInteractionMode` (`modes/DragMode.ts`), using picking. |
| 3 | **Walk** | Hold W/S to walk the player, A/D to turn; the wheel moves the camera closer or farther. The camera stays behind the player. | The shared mode from `../common`, subclassed to add the number keys (`modes/SceneWalkMode.ts`). |
| 4 | **Look** | Click to lock the pointer, then move the mouse to look around; W/A/S/D move, E/Q go up and down; Esc releases the pointer. | A subclass of the engine's pointer-lock mode (`modes/LookMode.ts`). |

Things to look at:
- **Modes only translate input.** Each callback turns an event into a call on the scene model (`placeBotAt`, `beginDrag`, `walkPlayer`, ...). The scene model decides what it means (which nodes can be dragged, staying on the ground).
- **The ground point under the cursor** (`GroundPointAtCursor` in `../common`): the cursor's ray, intersected with the ground plane.
- **Picking** (`DragMode.onDragStart`): `getNodeModelAtCursor(event)` returns the node under the cursor. The ground and the cursor ring are made unpickable so they never get in the way.
- **Click vs. drag**: a press calls `onDragStart` right away; it's a click only if it is released without moving more than a few pixels. Move handlers check `interaction.exceededClickSlop`.
- **Held keys** (Walk and Look): `timeUpdate` runs every frame and checks `getKeyDownState()`, and movement is scaled by the time since the last frame.
- **The wheel**: use `event.wheelDelta`, which is in pixels in every browser.
- **Lifecycle callbacks**: `beforeActivate`/`afterActivate`/`beforeDeactivate` set up and clean up (hiding the ring, releasing pointer lock).
- **Every mode class has an `@ALabel`.**

Not included: smoothed or eased camera motion, and polished first- or third-person controls.

## Contents:
- [./modes](./modes/README.md): The Drag, Look and Walk mode classes.
- [./nodes](./nodes/README.md): The cursor ring and its view.
- [./InteractionModesSceneModel.ts](./InteractionModesSceneModel.ts): The ground, player and bots, and what each mode's input means: placing, dragging, turning, walking.
- [./InteractionModesSceneController.ts](./InteractionModesSceneController.ts): The model→view specs, the four modes (Place is built here from callbacks), and the number keys.
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
