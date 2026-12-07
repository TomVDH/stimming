# Skipping stones (`stones/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Lab, tag "Stimmings Lab", Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.72 0.08 230)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Flick a flat stone low over a lake at dusk and count the skips.
The skill is a fast, flat throw.

## Rules

- No sound until Tom names each layer.
- One visual change per step. Tom judges each step live (`docs/plans/band8-interactive.md`, section 1).
- `skip.ts` and `flick.ts` stay free of three.js, so the test loads them.

## Direction

- A calm lake at dusk, seen low from the shore, behind the throwing hand. A far tree line and one low sun.
- Step 1 blocks the place in: the hand and the shore are simple shapes.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None (the stone choice comes later) |
| Actions | `Reset` (R): calms the lake and puts the stone back in the hand |
| Slider | None |
| How to play | Drag down to pull back; flick up to throw; let go low for a flat throw; lean the flick to aim; R to calm the lake |
| Settings | Quality and Reset |
| Dev (`?dev`) | Throw: flick strength, rise for a full lob, speed kept, bounce. Light: sun bearing, sun height, exposure. Camera: height, tilt, lens, fit width. |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | None |
| Drag | Press, drag back, flick up and release. Flick speed sets the stone speed. The rise of the release above the press sets the launch angle, 0 to 30 degrees. The lean of the flick sets the heading, 35 degrees each way. |
| Keys | R: Reset |
| Wheel, pinch, tilt | None |

A flick speed is the pointer velocity over its last 80 ms. A slow or backward flick throws nothing.
One stone flies at a time. The next stone is in the hand 0.7 s after the last one sinks.

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

A low camera over water with a stone in flight needs real 3D, so three.js 0.170 (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `pageReady`, `stage`, `reduced`, `onReducedChange`, `whenVisible`, `onQuality`, `pixelRatio` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 70 | The page |
| `src/main.ts` | 33 | Boot |
| `src/setup.ts` | 32 | Stage, renderer, intro |
| `src/state.ts` | 17 | Shared values |
| `src/loop.ts` | 43 | Frame loop |
| `src/view.ts` | 32 | Camera and canvas size |
| `src/skip.ts` | 63 | Pure flight and skip rule |
| `src/flick.ts` | 47 | Pure flick reading |
| `src/throw.ts` | 120 | Pointer, hand motion, touches |
| `src/counts.ts` | 34 | Skip counts on the water |
| `src/ui/bar.ts` | 47 | Bar and Dev rows |
| `src/scene/world.ts` | 22 | Scene, camera, lights, sun |
| `src/scene/sky.ts` | 60 | Sky, sun and tree line |
| `src/scene/water.ts` | 77 | Lake and rings |
| `src/scene/shore.ts` | 41 | Gravel bank |
| `src/scene/hand.ts` | 46 | Hand and stone |
| `src/scene/splash.ts` | 39 | Droplets |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Canvas | Sky and water `ShaderMaterial`; `MeshStandardMaterial` | One forward pass with ACES tone mapping |

The water reflects the sky function, tree line included. There is no reflection pass.
A skip needs level speed over 2.5 m/s and an entry angle under 20 degrees. It keeps 0.85 of the level speed and lifts at 0.55 of the down speed.

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uRings` | vec4[32] | Ring x, z, start time, strength | Oldest slot goes first |
| `uTime` | float | Play clock for the rings | Seconds |
| `uDrift` | float | Clock of the slow swell; still under reduced motion | Seconds |
| `uSun` | vec3 | Direction to the sun | Bearing -16, height 5 degrees |

A ring grows at 1.2 m/s and fades over 4 s.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | None (step 4) |
| Idle | Full rate in play, 30 fps on the still lake, stops 60 s after the last input |
| Reduced motion | No swell drift; weaker rings and fewer droplets; the loop stops when the throw ends |
| Start-up | Shell default |
| Measured | Not yet |

## State and storage

None (the best count comes later).

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/stones-skip.test.mjs`: the skip rule, the speed loss, frame-rate independence and the flick reading.

## Known issues

- No favicon yet, so the console shows one 404 until Tom runs `tools/favicons.mjs` (`stimming-d7pq`).
- Steps 2 to 4 are open (`stimming-d7pq`).

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 1 |
| Version | None |
