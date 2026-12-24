# S 4417 b source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/gasgiant/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Page selection for the dive and `sound.html` |
| `dive.ts` | Bar, capsule and eye, gestures, frame loop and ladder |
| `brief.ts` | The briefing at Orbit: shots, cameras, timing |
| `brief-tsl.ts` | The briefing's light on WebGPU |
| `words.ts` | The briefing's lines and their type |
| `pages.ts`, `more.ts`, `press.ts` | The briefing's papers: drawing, later papers, texts |
| `ship.ts`, `ship-tsl.ts` | The ship: geometry, then light and place |
| `score.ts` | The briefing's ambience |
| `photo-tsl.ts` | The briefing's three old photographs of the star, on WebGPU |
| `scope.ts` | The briefing's telescope pictures and photographs: shared Probe camera, filters, Dev rows |
| `gpu.ts`, `three.ts` | Three.js WebGPU frame graph, materials, targets and simulated pane |
| `port.ts` | Pane projection and WebGL2 fallback |
| `soundlab.ts` | Standalone mixer and audio preview |
| `world.ts` | Planet, decks, light table, ring profile, palette and shared GLSL |
| `map.ts` | Pass 1: bands, storm and wake |
| `clouds.ts` | Pass 3: cloud march, voids, towers and zone programs |
| `shelves.ts` | Violet shelf shapes, light bake and crosswinds |
| `sky.ts` | Space, sun, rings and limb haze |
| `post.ts` | Pass 4: composite and final grade |
| `cabin.ts` | Capsule, window layers, weather, cracks and crush |
| `bolts.ts` | Lightning timing |
| `sound.ts` | Web Audio wind, hum and thunder |
| `bench.ts` | Benchmark table and frame timings |
| `benchmode.ts` | Benchmark URL mode and defaults |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
