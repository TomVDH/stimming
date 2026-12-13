# Degauss (`degauss/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | To write |
| Motto | To write |
| Shelf | Lab, tag "Stimmings Lab" |
| Stage | Concept |
| Series | None |
| Accent | `oklch(0.78 0.16 320)` |
| Sound | Yes |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A colour tube shows TV tree's test card. The shadow mask slowly takes on stray magnetism, so colour goes wrong in soft blotches. Degauss swirls the picture in rainbow rings and leaves it clean. A magnet on the glass bends the picture and leaves its own marks. Power folds the picture to one dot.

## Rules

- The test card is a Copy of TV tree's programme (`degauss/src/card.ts`). Keep it in step by hand.
- Purity error is a landing error in phosphor steps; each gun lands off by its own amount.
- Sound is muted by default (Tom, 2026-12-13).

## Direction

Tom, 2026-12-13: the magnet is in; the picture is a TV tree programme; the mask is a choice; sound muted.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Mask (segments): Dots, Slots, Stripes |
| Actions | `Degauss` (Space): one pulse of the coil. `Power` (P): off to a dot, on again |
| Slider | None |
| How to play | The controls |
| Settings | Quality and Reset |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Holds the magnet for a moment |
| Drag | Holds a magnet to the glass; it bends the picture and leaves marks |
| Keys | Space degausses; P switches power; 1 2 3 pick the mask |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Shader |
| Tier | Raw WebGL2 |
| Libraries | None |
| Importmap | Word for word |
<!-- /gen:stack -->

The picture is flat per-pixel maths, so raw WebGL2 draws it with no library.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `fitCanvas`, `reduced`, `onReducedChange`, `onQuality`, `audioKit`, `stage`, `pageReady` |
| `shared/intro.js` | `intro` |
| `shared/gl.js` | `TRI_VS`, `program`, `linked`, `target`, `free`, `bind`, `tri`, `onContextLoss` |
<!-- /gen:shared -->

## Files

<!-- gen:files -->
| File | Holds |
|---|---|
| `degauss/src/main.ts` | Bar, set state, magnet grid, loop, sound |
| `degauss/src/tube.ts` | The programme pass and the tube face shader |
| `degauss/src/card.ts` | The Copy of TV tree's test card |
<!-- /gen:files -->

## Render pipeline

1. The test card draws to a 640 by 480 texture with mips.
2. The face pass bulges the glass, sizes the raster for power, and adds the landing error: drift, magnet grid, live magnet and the coil's rings.
3. Each gun's light spills onto neighbour phosphors by its error; the mask picks which phosphor shows per device pixel.

## Sound

Muted by default. The degauss is a relay click, a falling thump and a 50 Hz hum that dies with the pulse. Power is a short whine.

## Quality and performance

The mask needs whole device pixels: one stripe is two CSS pixels, snapped. Slow frames lower the pixel budget in two rungs.

## State and storage

`stimming.degauss.mask`.

## Attributions

None. The test card is the project's own, from TV tree.

## Tests and QA

Checked in the pane at 800 by 600: swirl, magnet, mask choice, power off to a dot. Phone sizes and reduced motion: to check.

## Known issues

- The favicon is missing until Tom runs `tools/favicons.mjs`.
- Reference photos of a real degauss are not yet compared.

## Legacy build

None.

## History

- 2026-12-13: MVP in the Lab (stimming-1hgf).
