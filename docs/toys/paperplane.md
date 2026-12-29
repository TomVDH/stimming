# Paper plane (`paperplane/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Lab, Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.92 0.01 250)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Throw a paper plane down a tall office atrium. It glides, loops or stalls by how the hand throws it.
The fold changes the trim speed, so one flick flies three ways.

## Rules

- The plan is `docs/plans/band8-interactive.md`, section 3. Each step stops for Tom.
- The physics stays in `src/glide.ts`, free of three.js.
- No sound until Tom names each layer.

## Direction

- A tall empty office atrium in the evening: practical lamps, a stone floor, the plane in white paper.
- The long side holds four floors of glazed offices with stone piers, glass guards and oak rails. Most are dark; a few stay lit.
- The far end is one tall window onto a dusk skyline. A glass roof with steel ribs closes the top.
- Brass pendants and pier sconces light the room, with a soft haze round each. No neon.
- The polished floor mirrors the windows and lamps.
- The plane is ruled writing paper with fine crease lines.
- A plane at rest shows its distance above it, with the best below. A new best turns the number gold.
- The distance runs down the atrium from the hand to the first floor touch. The slide does not count.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Fold (segments, keys 1 2 3): Dart, Glider, Looper; remembered in `stimming.paperplane.fold` |
| Actions | `Reset` (R): the plane comes back to the hand |
| Slider | None |
| How to play | Drag back and flick to throw; the flick angle sets the climb; harder loops; a curved flick turns; 1 2 3 for the fold; R |
| Settings | Quality and Reset |
| Dev (`?dev`) | Throw: strength. Picture: exposure. Camera: along, distance, height, look ahead, look-at height, lens, fit width. |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | After a flight, puts a fresh plane in the hand |
| Drag | Press, drag back, flick forward (screen right) and release. The speed over the last 80 ms sets the throw speed. The angle sets the climb. A curved stroke sets a small turn. A backward or still release keeps the plane |
| Keys | 1 2 3 fold, R reset |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

A camera follows one object through a lit 3D room, so the toy is a Scene.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `onQuality`, `pageReady`, `pixelRatio`, `stage`, `whenVisible` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 68 | The page |
| `src/main.ts` | 32 | Boot |
| `src/setup.ts` | 33 | Stage, renderer, intro |
| `src/state.ts` | 18 | Shared values |
| `src/glide.ts` | 155 | Folds, glider, flick, throw |
| `src/hand.ts` | 56 | Pointer |
| `src/loop.ts` | 35 | Frame loop |
| `src/view.ts` | 52 | Follow camera and size |
| `src/ui/bar.ts` | 57 | Bar |
| `src/ui/tally.ts` | 54 | Distance label and the best |
| `src/scene/world.ts` | 20 | Scene and sky light |
| `src/scene/atrium.ts` | 10 | Loads the room |
| `src/scene/textures.ts` | 203 | Canvas pictures |
| `src/scene/materials.ts` | 17 | Shared materials |
| `src/scene/env.ts` | 22 | Reflections |
| `src/scene/parts.ts` | 41 | Instanced boxes |
| `src/scene/floor.ts` | 21 | Floor |
| `src/scene/offices.ts` | 59 | Office wall |
| `src/scene/lamps.ts` | 54 | Pendants and sconces |
| `src/scene/hall.ts` | 52 | Ends, roof, gallery |
| `src/scene/garden.ts` | 49 | Benches and trees |
| `src/scene/plane.ts` | 84 | The plane and its pose |
| `src/README.md` | 16 | Source map |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 2048 map | three.js | One skylight shadow that travels with the camera |
| Scene | Canvas | Standard and basic materials, instanced boxes | The atrium and the plane |
| Reflection | Canvas | Basic copies under a floor of opacity 0.8 | Mirrors windows, lamps and piers |

### Uniforms

None.

## Sound

| | |
|---|---|
| Graph | None |
| Engine | None |
| Voices | None |
| Sleep | None |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | None yet (step 4) |
| Idle | The loop stops when the plane rests and the camera is still |
| Reduced motion | None yet (step 4). There is no ambient drift |
| Start-up | Shell default; the canvas textures draw before the first frame |
| Measured | 2026-12-06, in-app pane, 2528 x 1408 canvas: median frame 17 ms in flight |

## State and storage

| Key | Holds |
|---|---|
| `stimming.paperplane.fold` | The picked fold |
| `stimming.paperplane.best` | The longest flight, in metres to one decimal |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | Credits page |
| Phugoid glider (F. W. Lanchester) | Technique | Public theory | This doc |

## Tests and QA

`tests/paperplane-glide.test.mjs`: the steady glide, the loop, the stall, the landing, the distance, the turn and the flick.

## Known issues

- No favicon yet; `tools/favicons.mjs` needs Tom (`stimming-ty63`).
- The distance label is not checked on a phone size (`stimming-ty63`).
- The tile and step 4 are open (`stimming-ty63`).

## Legacy build

"None." Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md` |
| Version | None |
