# TimedActionsAndSound

Animations that run for a set time, and sounds.

**What you see:** three cat-face bots standing in a row. Click a bot and it spins once around, easing in and out. Press N and every bot slides one spot to the right (the last one goes back to the first spot). Each spin and each slide plays a pop (turn your sound on). Drag to orbit, scroll to zoom, W/A/S/D/R/F to fly (the interaction mode "Spin and slide" is the Debug mode plus clicking and N).

Controls:
- **Tween**: the easing curve for the slide: Linear, EaseInOut, EaseOut, or Overshoot (goes past the spot and comes back).
- **SlideDuration**: how long a slide takes, in seconds.
- **PlaySounds**: turn the sounds off.

Things to look at:
- **Node timed actions** (`nodes/SpinningBotModel.ts`): `this.addTimedAction(callback, duration, actionOverCallback, tween, handle)` calls `callback(p)` every frame for `duration` seconds, with the progress `p` going from 0 to 1, then calls `actionOverCallback` once. The last call always has `p = 1`, so the action ends exactly where it should. The node must already be in the scene (timed actions run on the scene's clock).
- **A scene timed action** (`TimedActionsAndSoundSceneModel.slide`): the same thing on the scene model, moving all three bots at once. Each bot's position is the point a fraction `p` of the way from where it started to where it's going; the one that wraps around also swings back by `sin(πp)` so it passes behind the others.
- **Easing curves**: a `BezierTween(x1, y1, x2, y2)` reshapes the progress, like CSS `cubic-bezier`. The control points' x values must be between 0 and 1, but y values can go outside, which is how Overshoot goes past the end.
- **Handles**: an action started with a handle won't start again while one with the same handle is running, so clicking a spinning bot or pressing N during a slide does nothing. (`unsubscribe(handle)` cancels an action.)
- **Sound** (`PreloadAssets`, `playPop`): `AudioManager.LoadSound(name, path)` loads a file from `public/` (here `public/sounds/Pop1.wav`), and `AudioManager.playSound(name)` plays it. Browsers only allow sound after the user has clicked or pressed a key on the page, so play sounds in response to input.
- **Picking** (`SpinAndSlideMode.onClick` in the controller): `getNodeModelAtCursor(event)` returns the node model under the cursor; the scene model decides what to do with it.

Not included: animation rigs and keyframed character animation; sounds positioned in 3D; music.

## Contents:
- [./nodes](./nodes/README.md): The bot that spins with a node timed action.
- [./TimedActionsAndSoundSceneModel.ts](./TimedActionsAndSoundSceneModel.ts): The controls, the sound, the bots, spinning a clicked bot, and the slide (a scene timed action with a selectable tween).
- [./TimedActionsAndSoundSceneController.ts](./TimedActionsAndSoundSceneController.ts): The model→view specs and the Spin and slide mode (click to spin, N to slide).
- [./index.ts](./index.ts): Exports the scene's classes for `MainApp.tsx` and the example gallery, and its `Description` (shown above the render window).
- [./thumbnail.png](./thumbnail.png): The gallery thumbnail.
