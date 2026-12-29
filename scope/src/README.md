# Scope source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/scope/>.

## Load order

Only `main.ts` runs code at load. Other modules hold declarations.
The split table is `docs/plans/scope-split.md`. The recipe is `docs/reference/split-tool.md`.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Run-time setup and every load-time statement, in the old order |
| `state.ts` | Values that more than one module writes |
| `values.ts, types.ts, util.ts` | Values read at load across files, types, helpers |
| `signal/` | Signal space, shapes, the beam signal, traces |
| `crt/` | Phosphors, shaders, targets, passes, vignette |
| `sound/, tape/` | Sound, the tape and the full mix |
| `view/, ui/, hud.ts` | Layout, controls, power-on, HUD |
| `input.ts, loop.ts` | Pointer, loop and start |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
