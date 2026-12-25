# Chiikawa Storm Harbor

**[▶ Watch the demo on YouTube](https://youtu.be/dJC21aXcQkc)**

This is an interactive 3D simulation where Chiikawa rides on the cabin roof of a small boat that the user can drive around a harbor. W/S or the up/down arrows move the boat forward and backward, and A/D or the left/right arrows steer it. A camera follows behind the boat, and you can either drag the screen to orbit around, scroll to zoom, or press C to switch to a first-person bow camera. The water has layered waves that the boat steers on and reflects the sky/objects in the water (e.g., pillar, boat, etc.). The user can adjust the storm level (which makes the waves bigger, the water darker, and adds more foam, fog and wind), water color, reflection distortion (how much the reflection ripples), the strength and number of toon shading bands, the amount of foam. For the boat, the user can also change the thrust, turn rate, how much wind pushes it, how smoothly and with how much lag the camera follows. Finally, the weather controls can change the amount of rain and the fog's on/off switch and density. We also feature some debug settings (e.g., wave probes that are yellow markers where the code computes the wave height, so you can check that the boat really sits on the water that's drawn).



It was built with TypeScript, React, three.js and custom GLSL shaders, on top of the AniGraph engine, as a final
project for Cornell's CS 4620 (Introduction to Computer Graphics), Fall 2026.

## Quick start

You need [Node.js](https://nodejs.org/) (an LTS release) and [Yarn 1](https://classic.yarnpkg.com/).

```shell
git clone https://github.com/micheee568/chiikawaharbor.git
cd chiikawaharbor
yarn install
yarn start
```

Then open [http://localhost:3000](http://localhost:3000) if it doesn't open by itself. Press a key or click once to
turn on the sound, since browsers block audio until you interact with the page.

## Controls

| Input | Action |
|---|---|
| `W` / `↑` | Throttle forward |
| `S` / `↓` | Reverse |
| `A` / `←`, `D` / `→` | Steer left / right (the boat only turns while it is moving) |
| `C` | Switch between the chase camera and the first-person bow camera |
| Mouse drag | Orbit the chase camera (it recenters after about 2 seconds) |
| Scroll | Zoom the chase camera |

The control panel changes the scene while it runs:

| Group | Settings |
|---|---|
| Storm | `StormLevel`, from calm (0) to full storm (1) |
| Water | Water color, reflection distortion, toon amount, toon bands, foam amount |
| Boat | Thrust, turn rate, wind strength, floating on/off |
| Camera | Smoothing on/off, camera lag |
| Weather | Rain amount, fog on/off, fog density, outlines on/off, outline width, lightning on/off |
| Debug views | Wave probes, buoyancy points, and `FogDebugView` (linear depth, world height, outlines) |

The toon settings affect Chiikawa, the boat and the pillars as well as the water. Lightning only strikes when
`StormLevel` is above 0.5.

## How it works

### Water

- **Waves:** the surface is a 200 × 200 grid displaced in the vertex shader by a sum of four sine waves. Each wave's
  speed comes from its wavelength using the deep-water relation `ω = √(gk)`, and normals are computed analytically from
  the wave slopes.
- **Shared by the GPU and CPU:** the same wave function exists in GLSL and TypeScript, so the boat, rain and camera all
  react to the water you actually see. Turn on `ShowWaveProbes` to check that they match.
- **Planar reflection:** the scene is rendered a second time, at half resolution, from a camera mirrored across the
  water plane. Geometry below the water is clipped, and the wave normals distort the lookup so the reflection ripples.
- **Fresnel:** Schlick's approximation blends the water color with the reflection, so the water is more mirror-like at
  grazing angles.
- **Foam:** procedural cellular and value noise makes foam clusters that get stronger on wave crests and in storms.

### Shading

- **Toon shading:** light is quantized into flat bands with smoothed edges, plus a hard-edged highlight and a rim light.
  `ToonAmount` blends between this and Blinn-Phong shading on objects.
- **Ink outlines:** a full-screen pass finds jumps in the depth buffer and draws outlines there. They are drawn before
  the fog, so distant lines fade into the mist.

### Boat and cameras

- **Steering:** thrust, linear and quadratic drag, speed-dependent turning, and wind drift that grows with the storm.
- **Floating:** the wave height is sampled at the bow, stern, port and starboard sides to get a target height, pitch and
  roll. Damped springs move the boat toward that target, which gives it its bob and sway.
- **Chase camera:** frame-rate-independent smoothing, look-ahead based on speed, mouse orbit, zoom, and a check that
  keeps the camera above the waves.
- **Bow camera:** rides on the boat and tilts with it. Switching cameras eases the position and slerps the rotation.
- **Scene hierarchy:** the boat and Chiikawa are built from procedural geometry. Chiikawa and the boat's parts are child
  nodes of the hull, so they all move together. The motor turns with the rudder and the flag follows the wind.

### Weather

- **Rain:** up to 3,000 instanced streaks, drawn as billboards aligned to their velocity. Some make a splash where they
  hit the water.
- **Spray:** a pool of 1,500 camera-facing particles, with gravity and drag, for the bow spray and rain splashes.
- **Height fog:** a post-processing pass reconstructs each pixel's world position from the depth buffer, then applies
  exponential fog that is thickest near the water and grows with the storm.
- **Lightning and thunder:** randomly timed double flashes brighten the fog and moonlight, and thunder follows after a
  short delay. The rain sound gets louder with the storm.

### What happens each frame

1. **Reflection pass:** draw the scene from the mirrored camera into a texture.
2. **Main pass:** draw the scene, with the reflective water, into color and depth textures.
3. **Fog pass:** add outlines, fog and lightning flashes, and draw the result to the screen.

## Project layout

```text
src/
  MainApp.tsx              chooses which scene runs
  Scenes/StormHarbor/      our project
    StormHarborSceneModel.ts       scene setup, control panel settings, per-frame updates
    StormHarborSceneController.ts  render passes, skybox, input setup
    boat/                  geometry, steering, buoyancy, cameras, keyboard and mouse input
    characters/            Chiikawa
    objects/               harbor props and the shared object material
    water/                 water surface, reflection camera, wave probes
    waves/                 the CPU wave function
    weather/               rain, spray, fog, lightning
  Scenes/FinalProjectExampleScenes/   example scenes from the course starter code
  anigraph/                the AniGraph engine
public/
  shaders/stormwater/      waves, reflection, Fresnel, foam
  shaders/harborobject/    toon and Blinn-Phong object shading
  shaders/stormfog/        fog, outlines, lightning flash
  images/, models/, sounds/
```

## Credits

- **Made by** Avishi Trivedi, Michelle Mercer and Michelle Yang.
- **AniGraph engine, starter code and example scenes** were provided by the CS 4620 course staff.
- **Rain sound:** "20260531 Raining in Bangkok 01" by kijjaz, [Freesound](https://freesound.org/s/856405/), CC0.
- **Thunder sound:** "Thunder 08" by Emulius, [Freesound](https://freesound.org/s/744723/), CC0.
- **Other images, models and sounds** are credited in [public/models/sources.md](./public/models/sources.md).

Chiikawa was created by Nagano. This is an unofficial, non-commercial student fan project and is not affiliated with or
endorsed by the creator or rights holders.
