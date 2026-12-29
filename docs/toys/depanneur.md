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

A Montréal corner store at night, in falling snow, seen from a balcony across the street. The hand shovels the snow and the snow comes back. The night goes on by itself: people come for beer, beer sales stop at 11 pm, the crew clears the street.

## Rules

- The design and the build plan: `docs/plans/depanneur.md`. Tom judges each step before the next.
- `src/measures.ts` holds every size.
- No brand on the sign or the posters.

## Direction

- The shop is the only bright thing on the block.
- The street feels lived in: it never reads as one lit box in an empty place.

## Controls

The blockout has the shared settings only.

## Renderer and libraries

three.js 0.186.1, WebGPU; WebGL2 on Firefox-based browsers (`shared/backend.ts`). The importmap is ramen's, word for word. Bounce light: `shared/screenlight-tsl.ts`, SSGI on WebGPU, off on WebGL2.

## Shared modules

`stim.js`, `intro.js`, `detail.js`, `backend.ts`, `screenlight-tsl.ts`.

## Files

| File | Role |
|---|---|
| `src/main.ts` | Boot and wiring |
| `src/measures.ts` | Every size, the camera, the snow grid's place |
| `src/view.ts` | Renderer, camera fit, bounce light, frame loop |
| `src/scene/street.ts`, `shop.ts`, `kit.ts` | The set: blockout boxes and the lights |
| `src/snow/grid.ts` | The snow's height grid, pure |
| `src/snow/surface.ts` | The mesh that reads the grid |
| `src/ui/bar.ts` | The bar |

## Render pipeline

One scene pass, then the bounce light and its smoothing (`screenlight-tsl.ts`). AgX tone map. Two shadow maps: the shop's tubes and the street lamp.

## Sound

None.

## Quality and performance

Standard caps the frame at 1.4 million pixels and a pixel ratio of 1.5. The loop stops when the picture is still.

## State and storage

None.

## Attributions

None.

## Tests and QA

None yet. The snow grid gets its tests with the shovel.

## Known issues

- The blockout: plain boxes, blank posters, still snow.
- The frame time is not measured: the pane was hidden, and a hidden page draws slowly.

## Legacy build

None.

## History

- 2026-12-19: the design, then the blockout (`stimming-sayr`).
