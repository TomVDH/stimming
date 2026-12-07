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
- A board change keeps the board tests green: a clear path, a clear route, no hole under a wall.
- `qa.ts` gives `window.__qa` under `?qa` only: `peek()` and `place(x, z)`.

## Direction

A wooden board on a table, seen from above and a little in front. One warm lamp. A steel ball. No neon.
The face is maple with a printed route line and numbered holes. Walls and case are walnut with brass screws.
A green enamel desk lamp stands at the far left.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Board, segments: 1 lanes, 2 slalom, 3 spiral |
| Actions | `Reset` (R): ball to the start, board level |
| Slider | None |
| How to play | Move: tilt. Arrows: tilt. Brass ring: the goal. 1 2 3: pick a board. R: back to the start |
| Settings | Quality and Reset |
| Dev (`?dev`) | Board, Ball, Light, Camera |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Tilts toward that place while held (touch) |
| Drag | Tilts toward the finger; release levels the board |
| Keys | Arrows tilt fully while held; 1 2 3 pick a board; R restarts |
| Wheel, pinch, tilt | None |

A mouse tilts on hover. The board levels when the mouse leaves.

## Play

The clock starts when the ball first moves. It reads at the top right, over the best time for the board.
A hole ends the run: the word "Hole" and its number show, and the ball returns to the start.
The brass ring wins: the collar warms, and "Goal" or "New best" shows with the time.
The ball lands with one small hop and waits 0.35 s, so the hand can find level.
A ball too fast for a hole sags as it skips it. The clock pauses when the tab hides or the toy sleeps.

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three, `RoundedBoxGeometry` |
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
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts`, `env.ts` | Boot, renderer, loop, camera and haze, reflections |
| `src/roll.ts` | Ball physics: roll, wall bounce, hole rule |
| `src/boards.ts` | Three layouts and their printed routes, as data |
| `src/score.ts` | Clock text and best-time rules |
| `src/tilt.ts` | Pointer and keys to board tilt |
| `src/play.ts` | One turn: roll, drop, return, clock and best |
| `src/scene/` | World and table, desk lamp, board, printed face, case and knobs, ball, wood grain, shared parts |
| `src/ui/bar.ts`, `ui/hud.ts` | The bar; the time, best and word |
| `src/qa.ts` | Test hooks |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Shadow map | three.js | Lamp shadows |
| Main | Screen | `MeshStandardMaterial`, `MeshPhysicalMaterial` | The scene, ACES tone map, haze |

### Uniforms

None.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | Own watch: after 4 s, 2 s over 1/38 s drops to low |
| Idle | The loop stops when board and ball rest and no clock runs, or after 60 s without input |
| Reduced motion | The board follows twice as slowly; no hop; the goal collar and the word hold still |
| Start-up | Shell default. The wood textures are drawn at boot; the first frame waits for the font |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.tiltmaze.board` | The picked board, 1 to 3 |
| `stimming.tiltmaze.best.<n>` | The best time on board n, in seconds |

## Physics

One unit is 10 cm. Tilt is at most 8 degrees on each axis.
The ball takes 5/7 of the slope pull. A little rolling resistance and drag let it stop.
A wall bounce keeps 0.3 of the speed. A hole takes a ball under 4 units a second.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170, `RoundedBoxGeometry` | Library | MIT | None |
| Iosevka Term Slab 700 (shell font), hole numbers | Font | SIL OFL | None |

## Tests and QA

`tests/tiltmaze-roll.test.mjs`: roll, bounce, hole rule, clock and best, and the three boards.

## Known issues

- Boards 2 and 3 are not yet played through by hand (`stimming-jkga`).
- No sound. Sound needs Tom's yes.
- On a phone the board is small in portrait (step 4).

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 7 |
| Version | None |
