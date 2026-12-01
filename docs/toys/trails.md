# Star trails (`trails/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Sterrensporen /ˈstɛrənˌspoːrən/ |
| Motto | A very long exposure to staying up late. |
| Shelf | Main, number 29 |
| Stage | None |
| Series | After dark |
| Accent | `oklch(0.86 0.09 250)` |
| Sound | No in `toys.json`; gestures start optional synthesized sound |
| Legacy build | No |
| Signed off | Yes (`data-done`) |
<!-- /gen:identity -->

## Idea

A turning sky exposes arcs onto a photographic plate above a dark ridge. Three latitudes change the camera and celestial pole; exposure controls how long old light survives.
Holding the shutter adds live trails and opens a quiet pad. Meteors cross the plate with green light and panned ticks.

## Rules

- Preserve the K1 accumulation and decay section shared with Sonar and Cloud chamber.
- Keep the seeded sky, exposure timing and ping-pong plate behaviour unchanged in a port.
- Keep `FLASHGUARD` in the segment and bright passes.

## Direction

The sky fills the frame above one procedural ridge. Warm town glow, airglow, a turning Milky Way and restrained lens bloom give the long exposure depth without a three-dimensional scene.
The plate rests when its light has decayed. Reduced motion exposes an arc at once instead of turning continuously.

## Controls

<!-- gen:bar -->
Bar: v3 (`src/main.ts:25`).

| Slot | Holds |
|---|---|
| Top left (choice) | `Sky`: North, South, Equator; keys 1 to 3 |
| Bottom left (actions) | Shutter (hold Space), Clear (C) |
| Bottom right (slider) | `Exposure`, 0 to 1, default 0.5 |
| Key strip | hold open the shutter; release close it; 1 2 3 change the sky; C clear the plate |
| How to play (`help`) | Open the shutter by holding, Space or Enter; release to close; change the sky; clear the plate |
| Settings | Stars (Few, Some, Many), Colour (True, Monochrome), Meteors (Off, Some, Shower), Quality |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Opens the shutter while held |
| Drag | No separate effect; the pointer holds the shutter |
| Keys | Hold Space or Enter to expose; 1 to 3 select a sky; C clears the plate |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Shader |
| Tier | Raw WebGL2 |
| Libraries | Tone.js 15.0.4 through `audioKit()`; culori 4.0.1 through `shared/stim.js` |
| Importmap | Word for word |
<!-- /gen:stack -->

Instanced star segments and per-pixel sky, accumulation and bloom passes fit raw WebGL2 without a scene graph.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `audioKit`, `fitCanvas`, `whenVisible`, `reduced`, `onReducedChange`, `linFit`, `onQuality`, `stage`, `pageReady` |
| `shared/intro.js` | `intro` |
| `shared/flashguard.js` | `FLASHGUARD` |
<!-- /gen:shared -->

The page keeps its own WebGL program, target and pass plumbing. `docs/plans/ports.md` lists `shared/gl.js` for separate adoption work; this TypeScript port leaves it unchanged.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 70 | Page, stage, importmap and bundle entry |
| `src/main.ts` | 777 | Sky, exposure, WebGL passes, sound and controls in strict TypeScript |
| `tsconfig.json` | 12 | The toy's strict TypeScript project |
<!-- /gen:files -->

## Render pipeline

Two full-size accumulation targets ping-pong. Half-float targets preserve faint trails when supported; byte targets are the fallback.

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Decay | Alternate accumulation target | `DECAY` | Fades the plate by `exp(-dt / tau)` and subtracts the floor |
| Star and meteor segments | Current accumulation target | `SEG_VS` + `SEG_FS`, additive | Draws soft instanced lines with guarded light |
| Sky and plate | Full-size frame target | `SKY_FS` | Shades sky, airglow, Milky Way and exposed plate |
| Live stars | Full-size frame target | `SEG_VS` + `SEG_FS`, additive | Adds current star points |
| Bright | Half-size bloom target | `BRIGHT_FS` | Selects bright sky above the ridge |
| Blur | Half and quarter-size targets | `BLUR_FS` | Builds near glow and wide halo |
| Output | Screen | `OUT_FS` | Adds ridge, bloom, vignette, grain and output curve |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uK` | `float` | Plate decay per frame | `exp(-dt / tau)` |
| `uEps` | `float` | Residual-light floor | `0.0004 * dt`, or `0.6 / 255` |
| `uF`, `uR`, `uU` | `vec3` | Camera forward, right and up | Selected sky and viewport |
| `uP`, `uB1`, `uB2` | `vec3` | Celestial pole and basis | Selected latitude |
| `uTheta` | `float` | Sky rotation | Radians, `OMEGA = 0.055` per second |
| `uMono` | `float` | Monochrome plate mix | 0 or 1 |
| `uDomeAz` | `float` | Town-glow azimuth | Selected sky |
| `uHorizon`, `uSeed` | `float`, `float` | Ridge position and variation | Camera and sky |

## Sound

| | |
|---|---|
| Graph | `audioKit({ sleepMs: 3000 })`; Tone uses the kit context and output |
| Engine | Tone.js 15.0.4 |
| Voices | Shutter pad and two-part click, body thump, panned meteor tick |
| Sleep | `kit.rest()` when the shutter is shut and no meteors remain |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `fitCanvas(canvas, { budget: 2.2e6 })`; follows site Quality |
| Slow-frame step | None |
| Idle | Stops with the shutter closed, no meteors and more than 5.5 decay times since closing |
| Reduced motion | Stops continuous sky rotation; opening exposes one 0.7-radian arc immediately |
| Start-up | Parallel shader compilation; `libs`, `build`, `first-frame`; intro waits for `pageReady()` |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.trails.sky` | North, South or Equator |
| `stimming.trails.expo` | Exposure slider |
| `stimming.trails.count` | Star count |
| `stimming.trails.tint` | True colour or monochrome |
| `stimming.trails.meteors` | Meteor rate |
| `stimming.quality` | Site-wide graphics quality |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| Tone.js 15.0.4 | Audio library | MIT | No |
| culori 4.0.1 | Colour conversion through `shared/stim.js` | MIT | No |

## Tests and QA

No test file in `tests/`.
Run `npm run build`, then `npm run check`. Compare all skies, exposure, accumulation, reduced motion, sound and console in the in-app pane.
The TypeScript port's frame comparison remains open in `stimming-e4a3`.

## Known issues

- Frame and console comparison for the TypeScript port is open: `stimming-e4a3`.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-3s8z` (code health) |
| Port | `stimming-e4a3` |
| Plans | `docs/plans/ports.md` |
| Version | 1.5 in `toys.json` |
