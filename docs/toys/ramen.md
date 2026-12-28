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
- The bowl sits on a late-night walnut counter. A soft violet glow falls across the grain. Lacquered chopsticks sit on a striped ceramic rest.

## Controls

Bar: Ingredients, Clear (C), Heat. Click to add an ingredient or push one down. Drag to stir the broth or move an ingredient. ← →: stir. T: add the selected ingredient.

The opening bowl has one of each. Any cycles through both groups in tray order.

- **Ramen:** Narutomaki, Scallions, Gyoza, Nori, Chashu, Noodles, Egg and Mushroom.
- **Space:** Planet bao, Comet chilli and Moon pebble. The bao splits into three small moons. The chilli releases oil as it cooks.

## Renderer and libraries

Three.js 0.187.0 with the import map from `docs/standards/code.md`. Ramen uses WebGPU by default. Firefox-based browsers and `?gl` use WebGL2 (`shared/backend.ts`).

## Files

| File | Role |
|---|---|
| `src/main.ts` | Boot and the frame loop |
| `src/view.ts` | Renderer, camera, loop; a cut-down copy of the cauldron's view, no post chain |
| `src/scene/stage.ts` | The bowl's measures (`POT`, `soupR`) and the camera fit |
| `src/scene/bowl.ts` | The bowl and lights. The indigo rim meets the ivory inner glaze at the lip. |
| `src/scene/counter.ts`, `walnut.webp` | The counter, chopsticks, rest and contact shadows. The wood texture includes the violet glow. |
| `src/scene/soup.ts` | The cauldron's soup surface adapted to reflect the ivory glaze, with a narrow meniscus |
| `src/scene/things.ts` | The ingredient models, their wet surfaces and cooked pieces |
| `src/things/toppings.ts` | The five new ramen toppings, Planet bao and Comet chilli |
| `src/things/kinds.ts`, `src/sim/bodies.ts` | Float, cook, tint and split settings and simulation |
| `src/input.ts` | A copy of the cauldron's input; a drag on open broth stirs |
| `src/ui/bar.ts`, `src/ui/picks.ts` | Tray order, groups and illustrations |
| `src/color.ts`, `src/scene/{dye,ripples,tsl-common}.ts`, `src/sim/{fluid,tint}.ts`, `src/things/{egg,lib,moon,mushroom,noodles,slice,types}.ts` | Unchanged copies from `cauldron/src/` (2026-12-14) |

The four original portraits load from `cauldron/previews/`. Ramen draws the other portraits as SVG. `cauldron/tray.css` styles the tray.

## Sound

None.

## Known issues

- No favicon yet (`tools/favicons.mjs`: Tom runs it).
- Three.js warns when `src/things/lib.ts` passes `undefined` for the material side.
