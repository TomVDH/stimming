# Fireworks source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/fireworks/>.

## Load order

Only `main.ts` runs code at load. Other modules hold declarations.
Computed values stay in `main.ts`, so it is still the largest file.
The split table is `docs/plans/fireworks-split.md`. The recipe is `docs/reference/split-tool.md`.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Run-time setup and every load-time statement, in the old order |
| `state.ts` | Values that more than one module writes |
| `values.ts, types.ts, util.ts, tune.ts` | Values read at load across files, types, helpers, look knobs |
| `sky/` | Sky, snow, weather |
| `world/` | Land, places, festival, barges, water, city dimming |
| `fx/` | Burst lights, sparks, smoke |
| `shells/` | Patterns, launch, bill, meteors, showtime, finale, slow TV |
| `post/` | Bloom, orbs, grade, flares, post chain |
| `sound/, ui/` | Sound, bar, dev panel, your show |
| `loop.ts` | Frame, draw and ready |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
