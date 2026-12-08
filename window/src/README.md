# Window seat source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/window/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Page wiring, flight simulation, weather, events, audio, input and render passes |
| `bolts3.ts` | 3D lightning bolt geometry and discharge animation |
| `ode.ts` | Procedural island-world height and town map baker (`?ode`) |
| `shader.ts` | Outside sky/cloud/ground and cabin glass GLSL shaders and stand-in pass |
| `van.ts` | Vancouver map constants and coastline/land texture loader (`?van`) |
| `wing3.ts` | 3D wing, engine, navigation lights and control-surface mesh builder |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
