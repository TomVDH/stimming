# Intergalactic Ramen (`ramen/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None (Tom sets it) |
| Motto | None (Tom sets it) |
| Shelf | Lab, tag "Stimmings Lab", Slate |
| Stage | concept |
| Series | None |
| Accent | `linear-gradient(100deg, oklch(0.62 0.2 300), oklch(0.84 0.14 80))` (proposal) |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A spin-off of Soupe Nocturne (`cauldron/`), Tom, 2026-12-14. One bowl of ramen broth seen from a little above. A click adds an ingredient, a drag stirs, and the things float, cook and tint the broth.

## Rules

- The toy reuses the cauldron's soup and ingredient systems. The build bundles only `ramen/src/`, so the reused files are copies (see Files).
- Do not edit `cauldron/` from this toy's work.
- Shared effects come from `shared/`, never as a copy.

## Direction

- The name nods to Space Dandy's space ramen (Tom, 2026-12-14). It sets the mood and staging only: no characters, art or look from the show.
- The page is a blockout (bean `stimming-talj`).

## Controls

Bar: the Signal bar. Ingredients tray (Any, Noodles, Egg, Mushroom, Moon pebble), Clear (C), Heat slider. Click: add an ingredient, or push one down. Drag: stir the broth, or move an ingredient. ← →: stir. T: add an ingredient.

## Renderer and libraries

three.js 0.186.1, WebGPU; WebGL2 on Firefox-based browsers (`shared/backend.ts`). The importmap is the cauldron's, word for word.

## Files

| File | Role |
|---|---|
| `src/main.ts` | Boot and the frame loop |
| `src/view.ts` | Renderer, camera, loop; a cut-down copy of the cauldron's view, no post chain |
| `src/scene/stage.ts` | The bowl's measures (`POT`, `soupR`) and the camera fit |
| `src/scene/bowl.ts` | The bowl, table and lights. The indigo rim meets the ivory inner glaze at the lip. |
| `src/scene/soup.ts` | The cauldron's soup surface adapted to reflect the ivory glaze, with a narrow meniscus |
| `src/scene/things.ts` | A copy of the cauldron's thing views, with the four kinds loaded up front |
| `src/input.ts` | A copy of the cauldron's input; a drag on open broth stirs |
| `src/ui/bar.ts` | The bar, with the four picks |
| `src/color.ts`, `src/scene/{dye,ripples,tsl-common}.ts`, `src/sim/{bodies,fluid,tint}.ts`, `src/things/*`, `src/ui/picks.ts` | Unchanged copies from `cauldron/src/` (2026-12-14) |

The tray previews load from `cauldron/previews/`; `cauldron/tray.css` styles the tray.

## Sound

None.

## Known issues

- No favicon yet (`tools/favicons.mjs`: Tom runs it).
