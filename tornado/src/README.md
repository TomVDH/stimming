# Tornado alley source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/tornado/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Page wiring, renderer, input, simulation and frame loop |
| `bench.ts` | Benchmark run and results output |
| `benchmode.ts` | Benchmark mode detection and globals |
| `damage.ts` | Tornado damage, debris and damage texture |
| `farm.ts` | Farm buildings, damage and debris |
| `funnel.ts` | Funnel simulation, fields, shaders and controls |
| `infra.ts` | Infrastructure damage and debris |
| `line.ts` | Telephone poles, wires and damage |
| `pane.ts` | Window rain, blur and glass compositing |
| `plain.ts` | Terrain, trees and plain shading |
| `road.ts` | Road shading |
| `traffic.ts` | Vehicles, traffic motion and damage |
| `vdraw.ts` | Vehicle rendering and shared environment uniforms |
| `vmesh.ts` | Vehicle mesh construction |
| `vshape.ts` | Vehicle shape primitives |
| `wheat.ts` | Wheat field shading |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
