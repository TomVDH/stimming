# Deep Field source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/deepfield/>.
`main.ts` builds every object once at load; each module returns its parts and uniforms.

## Modules

| Path | Holds |
|---|---|
| `main.ts` | Boot, the camera's place per frame, the turn, input, the `?dev` hooks |
| `objects.ts` | The objects' specs and stops |
| `backend.ts`, `post.ts` | WebGPU or WebGL2; bloom, grade, grain, film curve |
| `view/` | The renderer and frame loop; the zoom maths |
| `objects/` | The noise bake, the disc galaxy, its stars, the elliptical galaxy, its jet and its ring, the sky, the cosmic web, the edge ball, the hall of mirrors |
| `objects/beyond.ts` | The thresholds past the mirrors: the random pick, the bag |
| `objects/beyond/` | One file per threshold; `kit.ts` builds the prop meshes |
| `ui/` | The bar and the tray glyphs |
| `sound.ts` | The space rumble, from Star Chart; muted by default |

## A new threshold

1. Add a file to `objects/beyond/` that returns a `Threshold`: an id, a group, and `fade`, `t` and `px` uniforms.
2. Scale it to `S`, the hall's radius; draw it round the origin in the hall's view axes.
3. Add its maker to `MAKERS` in `beyond.ts`. `?dev&beyond=<id>` holds it for checks.
4. Optional: `enter(t)` runs on each pick; a `deep` uniform takes the zoom on to the far stop, 0 to 1. The frame keeps no depth: draw order hides what is behind.
