# Frietkot source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/frietkot/>.

## Load order

Only `main.ts` runs code at load. Other modules hold declarations.
Computed values stay in `main.ts`, so it is still the largest file.
The split table is `docs/plans/frietkot-split.md`. The recipe is `docs/reference/split-tool.md`.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Run-time setup and every load-time statement, in the old order |
| `state.ts` | Values that more than one module writes |
| `values.ts, types.ts, util.ts, palette.ts` | Values read at load across files, types, helpers, colours |
| `world/` | Measures, light, square, bus stop, surfaces, far side |
| `shack/` | Fryer, spatter, boil, neon and its script, the cone |
| `sky/` | Weather |
| `fx/` | Steam, moths |
| `people/` | The people |
| `post/` | Bloom, grade, tilt-shift, post chain |
| `view/, sound/, ui/` | Camera and size, sound, bar |
| `loop.ts` | Ready and loop |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
