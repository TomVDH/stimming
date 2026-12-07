# Wrecking ball source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/wreckingball/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Page wiring, pointer input, controls, performance ladder and frame loop |
| `sim.ts` | Pendulum ball, rigid brick wall, sphere-set contacts and course-by-course rebuild |
| `scene.ts` | Three.js yard, dusk sky, brick and steel materials, chain, camera and post chain |
| `dust.ts` | Half-resolution raymarched brick dust volume, 3D value noise and blur pass |
| `sound.ts` | Synthesised impact, brick, chain and air whoosh audio on the shared kit |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
