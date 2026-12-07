# Tablecloth yank source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/tablecloth/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Page wiring, pointer input, controls and frame loop |
| `sim.ts` | Cloth, rigid pieces, liquid, shards, fire spread and reset |
| `scene.ts` | Three.js room, cloth, camera, lighting and post chain |
| `ware.ts` | Tableware meshes and materials |
| `shapes.ts` | Profiles, setting layout and shard plans |
| `fire.ts` | Fire and smoke fluid, volume shading and compositing |
| `sound.ts` | Synthesised impacts, cloth, liquid and fire audio |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
