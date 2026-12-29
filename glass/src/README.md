# Glass source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/glass/>.

## Load order

Only `main.ts` runs code at load. Other modules hold declarations.
The split table is `docs/plans/glass-split.md`. The recipe is `docs/reference/split-tool.md`.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Every load-time statement, in the old order |
| `state.ts` | Values that more than one module writes |
| `values.ts, types.ts, util.ts` | Values read at load across files, types, helpers |
| `crack/` | Cracks, faces, bodies, shards, replay, impact, pendulum, scoring |
| `render/` | Shaders, rendering, views and repairs |
| `ui/, sound.ts` | Bar, sound |
| `city.ts, pane.ts, tools.ts` | The city, the pane, the tools |
| `input.ts, loop.ts, start.ts` | Input, the loop, start |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
