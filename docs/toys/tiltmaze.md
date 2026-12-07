# Tilt maze (`tiltmaze/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Lab, Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.74 0.09 70)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A wooden labyrinth with a steel ball (idea 280). You tilt the board and steer the ball past the holes to the brass ring.
The hand leans the board; the ball has its own weight.

## Rules

- The physics stays in `roll.ts`, with no three.js import.
- Aim the pointer at the level plane, not at the tilted board.
- A board change keeps the path test green.

## Direction

A wooden board on a table, seen from above and a little in front. One warm lamp. A steel ball. No neon.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Reset` (R): ball to the start, board level |
| Slider | None |
| How to play | Move: tilt. Arrows: tilt. Brass ring: the goal. R: back to the start |
| Settings | Quality and Reset |
| Dev (`?dev`) | Board, Ball, Light, Camera |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Tilts toward that place while held (touch) |
| Drag | Tilts toward the finger; release levels the board |
| Keys | Arrows tilt fully while held |
| Wheel, pinch, tilt | None |

A mouse tilts on hover. The board levels when the mouse leaves.

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three, `RoomEnvironment` |
| Importmap | Word for word |
<!-- /gen:stack -->

Lit 3D objects seen through a camera: the Scene type.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `onQuality`, `onReducedChange`, `pageReady`, `pixelRatio`, `reduced`, `stage`, `whenVisible` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

None copied.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts`, `env.ts` | Boot, renderer, loop, camera, reflections |
| `src/roll.ts` | Ball physics: roll, wall bounce, hole rule |
| `src/boards.ts` | The layout, as data |
| `src/tilt.ts` | Pointer and keys to board tilt |
| `src/play.ts` | One turn: roll, drop, return |
| `src/scene/` | World and lamp, board, case and knobs, ball |
| `src/ui/bar.ts` | The bar |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Shadow map | three.js | Lamp shadows |
| Main | Screen | `MeshStandardMaterial` | The scene, ACES tone map |

### Uniforms

None.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | Own watch: after 4 s, 2 s over 1/38 s drops to low |
| Idle | The loop stops when the board and the ball rest, or after 60 s without input |
| Reduced motion | The board follows twice as slowly |
| Start-up | Shell default |
| Measured | Not yet |

## State and storage

None.

## Physics

One unit is 10 cm. Tilt is at most 8 degrees on each axis.
The ball takes 5/7 of the slope pull. A little rolling resistance and drag let it stop.
A wall bounce keeps 0.3 of the speed. A hole takes a ball under 4 units a second.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170, `RoomEnvironment` | Library | MIT | None |

## Tests and QA

`tests/tiltmaze-roll.test.mjs`: roll, bounce, hole rule, and a clear path on the board.

## Known issues

- One board of three. Board choice and best times are not built (`stimming-jkga`).
- On a phone the board is small in portrait (step 4).

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 7 |
| Version | None |
