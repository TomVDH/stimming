# Boomerang (`boomerang/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Slate, tag "Stimmings Lab" |
| Stage | None |
| Series | None |
| Accent | `oklch(0.76 0.12 75)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 300. Throw a boomerang across a field. It curves home. Catch it.

## Rules

- The flight stays simple: a turn circle, lift from speed, drag. No full aerodynamics.
- `flight.ts` holds all flight maths and imports no three.js.
- Drag is 0.001 v², not the plan's 0.02 v². At 0.02 the boomerang falls before the loop closes.
- The flick curve is flat in the middle, so a normal flick comes home.
- One try each pass. A tap within 10 m that fails uses it up and says why.
- The wind always crosses the view. Aim into it to cancel it; more wind needs more aim.
- Light wind: one level, and the side holds for a few throws. Gusty: three levels, a new side each throw.
- A miss, a Reset in flight or a new wind pick ends the run.

## Direction

- An open grass field, late afternoon, from the thrower's eyes. Long shadows.
- A low warm sun at the front left. Long tree shadows cross the grass.
- A post and rail fence, lone oaks, a wood, and two far lines in haze.
- The flying boomerang is drawn 1.7 times its size near the eye and up to 3 times at 24 m, and glows a little, so it reads.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | `Wind` segments (1 2 3): Off, Light, Gusty |
| Actions | `Reset` (R): the boomerang is back in the hand, the head faces front |
| Slider | None |
| How to play | Drag down, flick up; flick sideways; tap; into the wind; 1 2 3; R |
| Settings | Quality and Reset |
| Dev (`?dev`) | Flight: turn radius, drag, climb. Camera: eye height, lens, rest tilt, head speed. Daytime: hour. Sky: cloud cover |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | In flight: catches, if it is within 1.5 m of the eye and under 2.5 m |
| Drag | Drag down, flick up: throws. Flick speed sets speed, flick angle sets heading |
| Keys | 1 2 3: wind. R: reset |
| Wheel, pinch, tilt | None |

The head follows the boomerang. The next throw goes where the head faces.
A missed boomerang lands with a puff of grass, skids, and is back in the hand after 2.5 s.
A catch kicks the hand.

The stage shows the run, the best and the wind arrows at the top left.
A word shows for a moment: Caught, Missed, Too early, Too late, Too high, Out of reach.
Type: Iosevka Term Slab. Tally 500; wind and word 800.

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

A camera turns through lit 3D objects, so three.js WebGL.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `onQuality` |
| `shared/intro.js` | `intro` |
| `shared/detail.js` | `detail` |
| `shared/sky.js` | `SKY`, `skyAt` |
| `shared/daytime.js` | `dayAt` |
| `shared/daytime-fx.js`, `shared/fxrows.js` | `DAYTIME_FX`, `fxValues`, `fxRows` |
| `shared/devrows.js` | `DEV_ROWS`, `moduleRows` |
| `shared/fx-presets.js` | `fxPreset`, `fxStored` |
<!-- /gen:shared -->

Local copies of shared code: none. The sun's disc and glow in `sky.ts` are the toy's own: `sky.js` draws no disc. `world.ts` takes the sun's colour and level, the fill colour and the haze colour from `dayAt()` at the Daytime hour; the hour and the cloud cover are in `FX_PRESETS.boomerang` (`shared/fx-presets.js`); the sun's direction and the two light levels (key 5.8, fill 0.85) are the toy's own.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `src/main.ts` | Boot |
| `src/setup.ts` | Stage, canvas, renderer, intro |
| `src/state.ts` | Shared values |
| `src/flight.ts` | Flight, catch window, flick maths |
| `src/input.ts` | Pointer: wind-up, flick, catch tap |
| `src/loop.ts` | Frame loop, throw, catch, score and wind |
| `src/view.ts` | Head and canvas size |
| `src/scene/world.ts` | Scene, camera, the hour, sun, fill and haze |
| `src/scene/sky.ts` | The shared sky and cloud, the sun's disc, far tree lines |
| `src/scene/ground.ts` | Turf with dry and lush patches |
| `src/scene/grass.ts` | Tufts and seed heads |
| `src/scene/fence.ts` | Post and rail fence |
| `src/scene/trees.ts` | Leaf-card crowns and trunks |
| `src/scene/foliage.ts` | Leaf and blade shading |
| `src/scene/rand.ts` | The fixed seed |
| `src/scene/trim.ts` | The cuts for a slow device |
| `src/scene/boomerang.ts` | The flying and the held boomerang |
| `src/scene/puff.ts` | Grass bits at a landing |
| `src/ui/bar.ts` | The bar |
| `src/ui/hud.ts` | The tally, the wind and the word |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Shadow map 2048, or 1024 | three.js; leaf depth material | Sun shadows, 120 m box |
| Main | Screen | Standard materials; `SKY` from `shared/sky.js` | The field |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uSun` | vec3 | Sun direction in the sky | Fixed |
| `uZen`, `uMid`, `uBand`, `uAnti` | colour | The sky palette, `skyAt()` at the Daytime hour | Hour 17 |
| `uCloudLit`, `uCloudShade`, `uCover` | colour, float | Cloud colours and cover | Cover 0.4, the module default |
| `uGlow` | float | Light through leaves and blades toward the sun | 0.55 leaves, 0.12 grass |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`; shell caps |
| Slow-frame step | `detail()`, 3 rungs: pixel ratio; shadow 1024; half the tufts, 60% of the leaves |
| Idle | The loop stops when no flight, head turn, kick or puff is in motion. A still wind-up draws nothing |
| Hidden | The loop stops; a wind-up is dropped |
| Leave | The renderer is disposed, unless the page is kept |
| Reduced motion | Slower spin, gentler head turn, softer kick, fewer grass bits, no word movement |
| Start-up | Shell default; the field builds behind the intro |
| Measured | 62 fps in flight at 2016 x 1504, in-app pane, 2026-12-06 |

## State and storage

| Key | Holds |
|---|---|
| `stimming.boomerang.best` | The best run of catches |
| `stimming.boomerang.wind` | The wind pick |

Dev rows persist through the shell.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.187.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/boomerang-flight.test.mjs`: return, catch window, weak and wild throws, flick, wind, aim, tap results.

A change must pass: the tests, `npm run check`, a throw, a catch and a miss in the in-app pane, 1280 px, 375 x 812 and 812 x 375.
The scene modules share one seed. A new import order moves the trees: keep the order in `main.ts`.

## Known issues

- Reduced motion is not checked on a device.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Bean | `stimming-0u78` |
| Plans | `docs/plans/band8-interactive.md`, section 2 |
