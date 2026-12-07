# Yo-yo (`yoyo/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Lab, tag "Stimmings Lab", Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.68 0.17 25)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 301. Throw the yo-yo down, let it sleep, tug it home.
The pointer is the hand. The timing of the tug is the skill.

## Rules

- One visual change per step. Tom judges each step live (`docs/plans/band8-interactive.md`).
- No sound until Tom names each layer.

## Direction

- A close side view. The string comes down from the top of the frame. A warm room behind, out of focus (`docs/plans/band8-interactive.md`, section 4).
- Step 1 blocks the room in with plain shapes. The blur and the materials come in step 2.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Axle (segments, keys 1 2): Fixed, Bearing; remembered in `stimming.yoyo.axle` |
| Actions | `Reset` (R): the yo-yo goes back to the hand |
| Slider | None |
| How to play | Drag down fast to throw; wait to let it sleep; flick up to tug; drag up slowly to wind a dead one; 1 2 for the axle; R to reset |
| Settings | Quality and Reset |
| Dev (`?dev`) | Axle: fixed and bearing spin life. Hand: throw speed, tug speed, throw power. Picture: exposure. Camera: across, height, distance, lens |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | None |
| Drag | Moves the hand. Fast down throws. Fast up tugs a sleeper. Slow up winds a limp yo-yo. Sideways swings the string |
| Keys | 1, 2: Fixed, Bearing. R: reset |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; addon `RoomEnvironment` |
| Importmap | Word for word |
<!-- /gen:stack -->

A lacquered body and a room with depth need real 3D shading, so three.js 0.170 (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `reduced`, `onReducedChange`, `whenVisible`, `pixelRatio`, `onQuality` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

Local copies of shared code: None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 60 | The page |
| `src/main.ts` | 32 | Boot |
| `src/setup.ts` | 30 | Stage, renderer, intro |
| `src/state.ts` | 11 | Shared values |
| `src/loop.ts` | 23 | Frame loop |
| `src/view.ts` | 27 | Camera and size |
| `src/yoyo.ts` | 126 | Pure physics |
| `src/flick.ts` | 18 | Pure stroke speed |
| `src/input.ts` | 88 | Pointer: drag, throw, tug, wind |
| `src/rig.ts` | 59 | Joins physics and scene |
| `src/ui/bar.ts` | 60 | Bar and Dev rows |
| `src/scene/world.ts` | 24 | Scene, camera, lights |
| `src/scene/room.ts` | 40 | The room |
| `src/scene/body.ts` | 80 | The yo-yo |
| `src/scene/hand.ts` | 40 | Hand and string |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Canvas | Standard, physical and basic materials; ACES tone map | Draws the room, hand, string and yo-yo |

### Uniforms

None.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | None |
| Idle | The loop stops when the pointer is up and the yo-yo is at rest |
| Reduced motion | The swing gets a softer kick and settles sooner |
| Start-up | Shell default |
| Measured | None |

## State and storage

| Key | Holds |
|---|---|
| `stimming.yoyo.axle` | The axle choice |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/yoyo-yoyo.test.mjs`: the down acceleration, the sleep, the tug limit, the wind and the stroke speed.

## Known issues

- No favicon yet: `shared/favicons/yoyo.png` gives a 404 until Tom runs the favicon tool.
- No keyboard throw or tug.

## Legacy build

"None." Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md` |
| Version | None |
