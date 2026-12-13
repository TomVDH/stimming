# Train Ride source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/trainride/>.
The dev server finds TypeScript toys when it starts: restart it once after a toy gains `src/main.ts`.

## Load order

Each module builds its part of the scene when it loads, so the order is fixed.
The first import of each module is the module before it (`// Load order: ...`). `main.ts` imports the last one.
A new module goes into that chain at the place it loads; never import a later module for its side effects.
Imports of later modules are fine for names used inside functions: the chain keeps them from loading early.
The chain runs: `state`, `setup`, `route/load`, then the outside, the line, the stations, the cabin, the ride, the post chain, sound and the shell.
`world/base.ts` holds the seeded random stream; the scene draws from it in load order, so a moved module moves every random placement.

## Modules

| Folder | Holds |
|---|---|
| `state.ts` | `state`: the values that more than one module writes, with their types |
| `setup.ts` | The intro, settings, URL switches, the stage, the canvas, the renderer |
| `route/` | The route loader (every baked map and data file, and `ride.json`) and the file shapes |
| `world/` | The seed, the outside scene and its camera, the land shader and its maps (a city's ground: `ride.json` `cities`), land tiles and the tile bake, terrain, mapped roads, town lights, street lamps and cars, rain in the air |
| `sky/` | Light, sky and haze for night and day; a city's night glow (`ride.json` `cities`); the PBR model; the sky dome |
| `props/` | The placer kit, trees and shrubs, OSM houses and churches, fences and roadside items, noise walls, trench walls and sign gantries (a line's `walls.json`, `trench.json`, `gantries.json`) |
| `line/` | The carriage's light on the parapet, the track bed, tunnels, bridges and roads over the line |
| `life/` | Boats, birds and a plane |
| `station/` | Platforms, canopies, clocks, station houses, the terminus yard and hall, underground halls (`ride.json` `underground`), train sheds (`ride.json` `sheds`) with people (Frietkot's figures, `../../frietkot/figures.js`), people on open platforms (`people.ts`, the same figures), benches and departure boards, name signs |
| `trains/` | Train sides: the oncoming train and the trains standing at the terminus |
| `cabin/` | The window and its glass, the passenger display, bokeh, the seat-number plate and the etched railway mark (`ride.json` `train`), the carriage reflection |
| `view/` | The head and framing; resize and the slow-frame rung |
| `ride/` | Motion, weather, hours, stops, the speed model, the update step and `S`, the scene's API |
| `post/` | The scene pass, bloom, the grade, output |
| `sound/` | The cabin recording, pass-bys, points and joints, doors, the horn |
| `loop.ts` | The frame loop and sleep |
| `input.ts` | Pointer and touch: lean, look, pinch |
| `bar.ts` | The bar and its settings, weather drift, keys |
| `lineui.ts` | The Route strip |
| `dev.ts` | `?dev` rows |
| `main.ts` | The first compile and the start |

## Types

- Strict TypeScript. `npm run check` runs tsc on `trainride/tsconfig.json`.
- `state.ts` types every shared field. Each module exports the types other modules read.
- `route/types.ts` types the files the bake writes.

## Rules

- A module writes only its own variables. A value that two modules write lives on `state`.
- The bake (`../tools/`) writes the maps and data; the page reads only what it writes, plus `../ride.json`.
- The engine names no place: a station, a stretch or a set piece comes from `ride.json`.
- The data loads relative to the page, so another page can run this bundle on its own line.
- Settings and the sound mix key on the page's folder name (`stimming.<folder>.*`); `ride.json` can point `sound` at another folder.
