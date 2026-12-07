# Bread Machine source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/broodsnijder/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Page wiring, bakery scene, slicer loop, physics, audio and input |
| `arrivals.ts` | New-loaf arrival animations |
| `bag.ts` | Paper bag geometry and bagging animation |
| `board.ts` | Wooden counter, chopping board and bread knife |
| `film.ts` | Cut-shot film frame, crop bars and title cards |
| `finishes.ts` | Special cut finishes and themed slice sequences |
| `loaf.ts` | Procedural loaf geometry, crust/crumb textures and slice meshes |
| `machine.ts` | Enamel bread slicer body, cradle, blade rack and lever meshes |
| `review.ts` | Review/QA overlay and motion controls (`?review`) |
| `tray.ts` | Outfeed tray, crumb catch and counter props |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
