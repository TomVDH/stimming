# Fidget source

TypeScript. `tools/build.mjs` bundles `main.ts` and its dynamic imports to `../dist/`; `index.html` loads `dist/main.js`.
Run `npm run dev` from the repo root, then open <http://localhost:8000/fidget/>.

## Modules

| Path | Holds |
|---|---|
| `main.ts` | The shell and bar, board layout, part mounting, shuffle and reset |
| `kit.ts` | SVG drawing, colour, materials, springs, the wake-driven frame loop, board state and sound primitives |
| `parts/index.ts` | The registry of all 51 controls and their dynamic imports |
| `parts/*.ts` | One self-contained control per file: markup, SVG, motion, input and voices |

`main.ts` mounts only `dial`, `tog`, `joy`, `keys` and `fader`. The other registry entries stay registered but unmounted; adding one to the visible board is a separate change.
Each part exports a `Part`. Its `mount` returns the bodies driven by `kit.ts`, the moves used by board sweeps, and an optional cleanup function.

## Rules

- Strict TypeScript. `npm run check` includes `fidget/tsconfig.json`.
- Keep one control per part module. Share drawing and sound through `kit.ts` rather than adding a second kit.
- Preserve dynamic loading through `parts/index.ts`; do not turn the registry into static imports.
- A still board does no per-frame work. Bodies run only after `wake()` until `busy()` returns false.
