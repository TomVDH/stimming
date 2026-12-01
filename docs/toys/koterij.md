# Koterij (`koterij/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Koterij /koːtəˈrɛi/ |
| Motto | None |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | None |
| Series | Belgium |
| Accent | `oklch(0.7 0.12 45)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

One narrow Belgian row house, seen from its back garden at dusk.
A tap drops an extension against the back wall: an annex, a veranda, a pigeon loft, a corrugated roof, a shed.
Each piece lands with weight on the ground or on the pile. No two piles are the same.

## Rules

- The stage has no words.
- A piece moves at real speed: gravity is 9.81 m/s². Do not speed it up.
- No sound layer without Tom's yes.
- The toy is an MVP in the Lab. Add nothing Tom did not ask for.

## Direction

- The brief (Tom, 2026-11-29): the joke is the Belgian habit of piling extensions behind a house.
- Practical light, real materials, little neon: one lit window, brick, zinc, felt, concrete panels.
- Big things move slowly and heavily.

## Controls

<!-- gen:bar -->
Bar: v2 (shell default).

| Slot | Holds |
|---|---|
| Top left (choice) | None |
| Bottom left (actions) | None |
| Bottom right (slider) | None |
| Key strip | `[CLICK] add a piece`, `[SPACE] add a piece` |
| Settings | Quality, Reset |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Drops one piece. The pointer's x sets where it lands. |
| Drag | Nothing: a press that moves over 8 px drops no piece. |
| Keys | Space or Enter drops one piece at a random place. |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Sketch |
| Tier | Canvas 2D |
| Libraries | None |
| Importmap | Word for word |
<!-- /gen:stack -->

The scene is some tens of flat shapes with no camera and no lighting model, so Canvas 2D draws it (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `reduced`, `css`, `stage`, `pageReady` |
| `shared/detail.js` | `detail` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

Local copies of shared code: none.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 728 | The page, script inline |
<!-- /gen:files -->

## Render pipeline

The scene is in metres, y up, origin at the foot of the back wall.

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Background | Offscreen canvas | 2D fills | Sky, the row, the house, the garden, the fences. Built once per size and seed. |
| Frame | Stage canvas | 2D fills | The background, each piece in drop order, dust, the Reset fade. |

How a piece lands:
- The house and the piece looks come from two seeded streams. Reset rolls a new seed.
- A piece rests on the highest roof point under its span (`surfAt`, `under`).
- A corner with a gap under it gets a leg: concrete blocks under 0.5 m, a wood prop above.
- The support's reach under the span sets a small lean.
- A piece that would pass the ridge (9.4 m), or a seventeenth piece, is refused: the pile shudders.
- A piece dropped over a piece still in the air rides down on it.

### Uniforms

None.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`; cap 2, budget 3.2e6 pixels |
| Slow-frame step | `detail()` |
| Idle | The loop stops when no piece moves, no dust lives and no fade runs. At rest there is no rAF. |
| Reduced motion | No fall, bounce, dust, shudder or Reset fade. A piece fades in at its place in 0.25 s. |
| Start-up | Shell default |
| Measured | Not measured. |

## State and storage

None. The toy stores nothing; a reload gives a new house.

## Attributions

None.

## Tests and QA

- 2026-11-29, in-app pane: taps and keys drop pieces, the pile stacks, Reset gives a new house, 0 rAF calls in 3 s at rest, sizes 1280 x 800, 375 x 812 and 812 x 375.
- Not checked: reduced motion in a browser (the pane cannot set it), real-device frame rate, motion at full frame rate (the pane was throttled).

## Known issues

- `shared/favicons/koterij.png` does not exist: the page logs one 404. `tools/favicons.mjs` makes it and launches a browser, so it waits for Tom.
- The pieces draw flat at the wall plane; the garden floor and fences use one-point perspective.

## Legacy build

None.

## History

- 2026-11-29: MVP in the Lab (`stimming-wdvo`).
