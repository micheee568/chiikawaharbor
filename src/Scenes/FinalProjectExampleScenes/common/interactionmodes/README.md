# interactionmodes

`ExampleWalkInteractionMode`: steer a player with held keys (W/S or ↑/↓ walk, A/D or ←/→ turn), with a camera that stays at a fixed offset behind and above the player. The mouse wheel changes the distance.

Things to notice:
- Held keys are checked every frame in `timeUpdate` with `getKeyDownState()`, and movement is scaled by the time since the last frame, so speed doesn't depend on the frame rate or the keyboard's repeat rate.
- The camera **snaps** to its place behind the player every frame. It doesn't lag or ease; smoothing camera motion is not included.
- The mode only translates input: it calls `walkPlayer(forward, turn, dt)` on the scene model, which decides what walking means (for example, keeping the player on the terrain). A scene model that uses this mode implements the `WalkingSceneModel` interface.

`GroundPicking.ts` has the math for finding the ground point under the cursor (used by the click-to-add and click-to-place examples).

## Contents:
- [./GroundPicking.ts](./GroundPicking.ts): `GroundPointAtCursor`: the point on a horizontal plane under the cursor, by casting the cursor's ray.
- [./ExampleWalkInteractionMode.ts](./ExampleWalkInteractionMode.ts): The walk mode and the `WalkingSceneModel` interface it needs.
- [./index.ts](./index.ts): Exports.
