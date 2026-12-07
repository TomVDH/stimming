<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Robot car park (`carpark/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Lab, tag "Stimmings Lab", Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.80 0.15 95)`, safety yellow |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 381, group E. Bean `stimming-i9j0`. Plan: [carpark.md](../plans/carpark.md).
A cutaway of a robot parking tower, 6 bays wide and 5 floors high. Cars stand side on, on steel pallets, with a few gaps.
Tap a car. The pallets shuffle like a slide puzzle until the car stands at the exit bay; the car drives out and a new car backs in.

## Rules

- Big parts move slowly and heavily. Each move eases in and out, with a pause between moves.
- The planner stays pure in `src/tower.ts`, with its test.
- Cars come from `shared/cars.js` from step 2. No edit in `shared/`.
- The camera's point of view is a set of Dev rows (`?dev`).

## Direction

Step 1 is grey blocks. The look comes in plan steps 2 to 4: real cars, the steel tower, night with practical lamps and a beacon.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Fetch` (F): fetch a random car. `Reset` (R): a new tower |
| Slider | None |
| How to play | Tap a car, F, R |
| Settings | Quality and Reset |
| Dev (`?dev`) | Tower: slide, lift and pause times; drive out, empty street and back in times. Light: key, sky fill. Picture: exposure. Camera: bearing, distance, height, look along, look at height, lens, fit width |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | A car: fetch it. A tap during a run waits in a queue of one |
| Drag | Nothing |
| Keys | Enter or F: fetch a random car. R: a new tower |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

A lit tower with depth and a fixed camera is a Scene; a few dozen pallets need no GPU sim.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `onQuality`, `onReducedChange`, `pageReady`, `pixelRatio`, `reduced`, `stage`, `whenVisible` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 60 | The page |
| `src/main.ts` | 41 | Boot |
| `src/setup.ts` | 33 | Stage, canvas, renderer, intro |
| `src/state.ts` | 9 | Frame loop state |
| `src/loop.ts` | 41 | Frame loop and draw |
| `src/view.ts` | 34 | Camera and canvas size |
| `src/input.ts` | 51 | Tap and keys |
| `src/tower.ts` | 173 | Slot grid, planner, clock (pure) |
| `src/park.ts` | 27 | The live tower |
| `src/run.ts` | 116 | One fetch |
| `src/scene/world.ts` | 23 | Scene, camera, lights |
| `src/scene/build.ts` | 76 | Tower, pallets, box cars |
| `src/ui/bar.ts` | 65 | Bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Screen | `MeshStandardMaterial` | The tower with one shadowed key light, ACES tone map |

### Uniforms

None.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` from the shell |
| Slow-frame step | None |
| Idle | The loop stops when no pallet and no car moves |
| Reduced motion | Each move shows at its end, with no travel |
| Start-up | Shell default |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.carpark.*` | Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/carpark-tower.test.mjs`: every pallet reaches the exit with legal moves, plans are fast, runs stay short, and timed moves never share a slot.

## Known issues

- No favicon yet: `tools/favicons.mjs` launches a browser, so Tom runs it.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/carpark.md` |
| Version | None |
