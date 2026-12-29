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

A small TV set shows TV tree's programmes; zap between them. The shadow mask slowly takes on stray magnetism, so colour goes wrong in soft blotches. Degauss swirls the picture in rainbow rings and leaves it clean. A magnet on the glass bends the picture and leaves its own marks. Power folds the picture to one dot.

## Rules

- The programmes are a Copy of TV tree's first 25 and Static (`degauss/src/channels.ts`). Keep them in step by hand.
- One mask only: the delta dot shadow mask (Tom, 2026-12-13: no choice).
- Purity error is a landing error in phosphor steps; each gun lands off by its own amount.
- Sound is muted by default (Tom, 2026-12-13).
- Eggs (Tom's picks, 2026-12-13): a magnet held still burns a dark stain only a degauss clears; four quick degausses tire the coil, which smokes from its top vents, hums sour and pulses weaker until it cools.

## Direction

Tom, 2026-12-13: the magnet is in; the picture is TV tree's programmes, with zapping; one CRT style, no choice; a small PBR TV frame; sound muted.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Degauss` (Space): one pulse of the coil. `Zap` (Z): the next channel. `Power` (P): off to a dot, on again |
| Slider | None |
| How to play | The controls |
| Settings | Quality and Reset |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | On a knob: the right one zaps, the left one is power. On the glass: the magnet for a moment |
| Drag | Holds a magnet to the glass; it bends the picture and leaves marks |
| Keys | Space degausses; Z and up or down zap; P switches power |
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
| `degauss/src/tube.ts` | The programme pass and the set shader: cabinet, glass, mask |
| `degauss/src/channels.ts` | The Copy of TV tree's programmes |
<!-- /gen:files -->

## Render pipeline

1. The channel draws to a 640 by 480 texture with mips; a zap mixes in static and rolls the frame.
   Each channel is its own small program. The set, Static and the current channel link first; the rest link four at a time behind. A channel not yet linked shows static.
2. The face pass bulges the glass, sizes the raster for power, and adds the landing error: drift, magnet grid, live magnet and the coil's rings.
3. Each gun's light spills onto neighbour phosphors by its error; the mask picks which phosphor shows per device pixel.
4. The cabinet: a height field gives normals; GGX shading of charcoal plastic, a satin metal lip and two knobs, lit by one key light, a soft room and the screen's own glow.

## Sound

Muted by default. The degauss is a relay click, a falling thump and a 50 Hz hum that dies with the pulse. Power is a short whine. A zap is a detent clack and a hiss of static.

## Quality and performance

The mask needs whole device pixels: one stripe is two CSS pixels, snapped. The set starts at 0.45 MP and pixel ratio 1; each 3 s of clean frames raises the budget one tier, to 3.2 MP. A slow tier steps down and becomes the ceiling. A lost GPU context shows the fail notice and never retries (GPU safety, Tom, 2026-12-13).

## State and storage

`stimming.degauss.channel`.

## Attributions

None. The test card is the project's own, from TV tree.

## Tests and QA

Checked in the pane at 800 by 600: swirl, magnet, burn, smoke, zap, power off to a dot. Phone sizes and reduced motion: to check.

## Known issues

- The favicon is missing until Tom runs `tools/favicons.mjs`.
- Reference photos of a real degauss are not yet compared.
- The smoke is a light 2D copy of the smoke lighting (density, light toward the key, Beer-Lambert), not `shared/fire.js`: that is a three.js WebGPU fluid.

## Legacy build

None.

## History

- 2026-12-13: MVP in the Lab (stimming-1hgf).
- 2026-12-13: one mask (dots); 25 channels with zapping; a small PBR cabinet with knobs.
- 2026-12-13: eggs: magnet burn-in; a tired coil smokes.
- 2026-12-13: one program per channel; the first frame needs about 0.7 s of shader work, down from one large program.
