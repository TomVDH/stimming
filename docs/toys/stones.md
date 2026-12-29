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
The skill is a fast flick.

## Rules

- No sound until Tom names each layer.
- One visual change per step. Tom judges each step live (`docs/plans/band8-interactive.md`, section 1).
- `skip.ts` and `flick.ts` stay free of three.js, so the test loads them.

## Direction

- A calm lake at dusk, seen low from the shore, behind the throwing hand. A far tree line and one low sun.
- The hand is one smooth skin with warm tips and a thumbnail, holding the stone for a side flick. A wool cuff covers the arm.
- The stone is flat water-worn slate with a lopsided outline, pale flecks and a quartz vein, so its spin shows. Its grain comes from 3D noise in the shader.
- The shore is wet gravel with a few rough rocks. The water is clear for 0.8 m out from the edge, so the stones on the bed show.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Stone (segments, keys 1 2 3): Flat, Round, Heavy |
| Actions | `Reset` (R): calms the lake and puts the stone back in the hand |
| Slider | None |
| How to play | Point left or right to aim; flick up to throw; 1 2 3 for the stone; R to calm the lake |
| Settings | Quality and Reset |
| Dev (`?dev`) | Throw: flick strength, launch angle, speed kept and bounce for each stone, aim line. Light: sun bearing, sun height, exposure. Camera: height, tilt, lens, fit width. |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | None. A mouse over the lake moves the aim. |
| Drag | Press, flick up and release; a drag back first is free. Flick speed sets the stone speed. Each throw leaves 4 degrees up from level, wherever you let go. Where you press sets the heading: the stone heads for the far shore above that spot, 35 degrees each way at most. The lean of the flick does not turn it. |
| Keys | 1 2 3: stone. R: Reset |
| Wheel, pinch, tilt | None |

A flick speed is the pointer velocity over its last 80 ms. A slow or backward flick throws nothing.
A faint dotted line on the water shows the heading while a stone waits and the pointer is on the lake.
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
| `index.html` | 72 | The page |
| `src/main.ts` | 33 | Boot |
| `src/setup.ts` | 32 | Stage, renderer, intro |
| `src/state.ts` | 19 | Shared values |
| `src/loop.ts` | 43 | Frame loop |
| `src/view.ts` | 32 | Camera and canvas size |
| `src/scene/aim.ts` | 32 | Aim dots |
| `src/skip.ts` | 71 | Pure flight and skip rule |
| `src/flick.ts` | 52 | Pure flick reading |
| `src/throw.ts` | 146 | Pointer, hand motion, touches |
| `src/counts.ts` | 44 | Skip counts on the water |
| `src/best.ts` | 15 | The most skips, kept |
| `src/ui/bar.ts` | 72 | Bar and Dev rows |
| `src/scene/world.ts` | 22 | Scene, camera, lights, sun |
| `src/scene/sky.ts` | 60 | Sky, sun and tree line |
| `src/scene/water.ts` | 88 | Lake and rings |
| `src/scene/shore.ts` | 141 | Wet gravel, shallows bed |
| `src/scene/blob.ts` | 89 | Smooth skin from tapered bones |
| `src/scene/hand.ts` | 105 | Hand and sleeve |
| `src/scene/stone.ts` | 62 | The throwing stone |
| `src/scene/splash.ts` | 39 | Droplets |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Canvas | Sky and water `ShaderMaterial`; `MeshStandardMaterial` | One forward pass with ACES tone mapping |

The water reflects the sky function, tree line included. There is no reflection pass.
The water is transparent over the shallows and clear inland of the shore line. `shore.ts` gives that line to both.
Gravel below 45 mm over the water darkens and shines. The grit texture is drawn in code at start.
A skip needs level speed over 2.5 m/s and an entry angle under 20 degrees.

| Stone | Level speed kept | Lift from the down speed | Feel |
|---|---|---|---|
| Flat | 0.85 | 0.55 | The most skips |
| Round | 0.72 | 0.72 | Few skips, high hops, the longest reach |
| Heavy | 0.78 | 0.35 | Low, short hops |

A pick during a flight applies to the next throw. All three stones look the same.
The total shows where the stone sinks, with the best below. A new best turns the total gold.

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
| Measured | First frame 0.7 s on localhost, pane (2026-12-06); frame rate not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.stones.stone` | The picked stone |
| `stimming.stones.best` | The most skips in one throw, with any stone |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/stones-skip.test.mjs`: the skip rule, the speed loss, the three stones, frame-rate independence and the flick reading.

## Known issues

- No favicon yet, so the console shows one 404 until Tom runs `tools/favicons.mjs` (`stimming-d7pq`).
- Parked: the look is not approved (Tom, 2026-12-23: "needs lots of work"). Step 4 is open (`stimming-d7pq`).

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 1 |
| Version | None |
