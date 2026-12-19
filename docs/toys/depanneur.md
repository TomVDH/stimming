# Dépanneur (`depanneur/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None (Tom sets it) |
| Motto | None (Tom sets it) |
| Shelf | None yet; Lab when Tom says |
| Stage | None |
| Series | None |
| Accent | `linear-gradient(100deg, oklch(0.6 0.19 28), oklch(0.86 0.13 90))` (proposal) |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A Montréal corner store at night, in falling snow, on a street corner, seen from one floor up across the crossing. The hand shovels the snow and the snow comes back. The night goes on by itself: people come for beer, beer sales stop at 11 pm, the crew clears the street.

## Rules

- The design and the build plan: `docs/plans/depanneur.md`. Tom judges each step before the next.
- `src/measures.ts` holds every size.
- Snow and weather come first. No other building or asset until Tom is happy with them (Tom, 2026-12-19).
- No brand on the sign or the posters.

## Direction

- The shop is the only bright thing on the block.
- The street feels lived in: it never reads as one lit box in an empty place.

## Controls

- Drag: shovel. Arrow keys: shovel at walking pace.
- The bar has the shared settings only.
- Dev (`?dev`): Weather (storm, rate, flake light), Snow (feather, crumbs, clumps, rubble, sheen) and the rows of `precipfield`.

## Renderer and libraries

three.js 0.186.1, WebGPU; WebGL2 on Firefox-based browsers (`shared/backend.ts`). The importmap is ramen's, word for word. Bounce light: `shared/screenlight-tsl.ts`, SSGI on WebGPU, off on WebGL2.

## Shared modules

`stim.js`, `intro.js`, `detail.js`, `backend.ts`, `screenlight-tsl.ts`, `volnoise-tsl.ts` (Perlin-Worley noise on the snow), `precipfield.js` and `precipfield-tsl.ts` (the flakes), `weather.js` (wind and gusts), `fx-presets.js`, `devrows.js`.

## Files

| File | Role |
|---|---|
| `src/main.ts` | Boot and wiring |
| `src/measures.ts` | Every size, the camera, the snow grid's place |
| `src/view.ts` | Renderer, camera fit, bounce light, frame loop |
| `src/input.ts` | The pointer and the arrow keys |
| `src/scene/` | The set: blockout boxes, still people and the lights |
| `src/snow/grid.ts` | The snow's height grid, pure: cut, pile, slide, fall |
| `src/snow/surface.ts` | The mesh that reads the grid |
| `src/snow/look.ts` | The snow's material: feathered cover, Worley clumps, satin sheen, wet ground |
| `src/snow/shovel.ts` | The blade, its load and its pace |
| `src/snow/flakes.ts` | The falling snow |
| `src/snow/weather.ts` | The storm: wind down the street, and snow back on cleared ground |
| `src/ui/bar.ts` | The bar |

## Render pipeline

One scene pass, then the bounce light and its smoothing (`screenlight-tsl.ts`). The flakes are a second scene, added over that frame: the smoothing would smear them. AgX tone map. Two shadow maps: the shop's tubes and the street lamp.

The snow is a grid of 400 x 400 cells of 5 cm on the CPU, sent to the GPU as one texture. The surface reads it with a cubic B-spline, so a cut across the grid shows no steps.

## Sound

None.

## Quality and performance

Standard caps the frame at 1.4 million pixels and a pixel ratio of 1.5. The snow keeps the loop awake; with reduced motion the flakes stand still and the loop stops.

Measured 2026-12-19 at 1249 x 784, WebGPU, GPU waited for: 5.5 to 6 ms a frame, of which the flakes take about 1 ms. The shovel adds 3 to 5 ms while it pushes.

## State and storage

None.

## Attributions

None.

## Tests and QA

`tests/depanneur-snow.test.mjs`: 16 tests. The blade keeps the snow's volume and scrapes to the ground; a pile holds no slope that is too steep; a wall shows no grid steps; the snowfall refills and stops.

## Known issues

- The blockout: plain boxes, blank posters, still people.
- A blank frame came up twice in a hidden pane. It did not come back; the cause is unknown.

## Legacy build

None.

## History

- 2026-12-19: the design, the blockout, Tom's pick of the corner, the shovel, the snow's look and the snowfall (`stimming-sayr`).
