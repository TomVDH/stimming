# Bread Machine source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/broodsnijder/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Every load-time statement, in the old order |
| `state.ts` | Values that more than one module writes |
| `values.ts`, `types.ts`, `util.ts`, `layout.ts` | Values read at load across files, types, helpers and tweens, measures |
| `breads.ts`, `shots.ts` | The breads and specials, the shots |
| `scene/` | three.js scene, cards, camera |
| `ways/` | The ways a loaf arrives |
| `machine/` | Pose, steps, power |
| `fx/` | Crumbs, eyes, sparks, screen effects |
| `ui/`, `input.ts`, `loop.ts` | Bar, pointer, frame loop and life cycle |
| `qa.ts` | The review play and fix list |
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
