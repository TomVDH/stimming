# Soap cutting source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/soap/>.

## Load order

Only `main.ts` runs code at load. Other modules hold declarations.
The split table is `docs/plans/soap-split.md`. The recipe is `docs/reference/split-tool.md`.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Every load-time statement, in the old order |
| `state.ts` | Values that more than one module writes |
| `values.ts, types.ts, util.ts` | Values read at load across files, types, helpers |
| `bar.ts, newbar.ts, surface.ts, pieces.ts, shavings.ts` | The bar of soap, its surface and what comes off it |
| `frames.ts, strokes.ts, autocut.ts, press.ts, blade.ts, preview.ts, blow.ts` | Cutting, pressing and blowing |
| `scene.ts, colour.ts, sound.ts` | three.js scene, colour, sound |
| `input.ts, loop.ts, start.ts` | Input and keys, the loop, start |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
