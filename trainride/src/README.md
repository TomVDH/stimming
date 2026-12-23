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
| `station/` | Platforms, canopies, clocks, station houses, the terminus yard and hall, underground halls (`ride.json` `underground`), train sheds (`ride.json` `sheds`) with people, and people on open platforms (`people.ts`): both draw the shared figures (`../../shared/figures.js`), benches and departure boards, name signs |
| `trains/` | Train sides: the oncoming train and the trains standing at the terminus |
| `cabin/` | The window and its glass, the passenger display, bokeh, the seat-number plate and the etched railway mark (`ride.json` `train`), the carriage reflection |
| `view/` | The head and framing; resize and the slow-frame rung |
| `ride/` | Motion, weather, hours, stops, the speed model, the update step and `S`, the scene's API |
| `post/` | The scene pass, bloom, the grade, output |
| `sound/` | The cabin recording, pass-bys, points and joints, doors, the horn |
| `loop.ts` | The frame loop and sleep |
| `input.ts` | Pointer and touch: lean, look, pinch |
| `bar.ts` | The bar and its settings, weather drift, keys |
| `lineui.ts` | The Route strip, schematic and scenic bookmarks from `ride.json` |
| `cabin/table.ts`, `cabin/tableArt.ts` | The hinged table, coffee, ticket and reading light. Bakes the surface maps on first open. Draws into the cabin target before bloom and grade. |
| `dev.ts` | `?dev` rows |
| `sheet.ts` | `?sheet`: the object sheet. It draws each recurring object alone, from the ride's own meshes and shaders, on a turntable; `main.ts` starts it in place of the ride |
| `main.ts` | The first compile and the start |

## The object sheet

- Open <http://localhost:8000/trainride/?sheet>; `?sheet=<kind id>` opens one kind; `&light=afternoon|evening|night|studio` sets the light.
- It holds the train at a route metre (`S.hold`), hides every other object, and draws the outside scene with its own camera.
- A placed prop (`props/kit.ts`) takes a name from `kind()`; the sheet finds its meshes by that name and fills one instance.
- The page is a model bench after City lab (`citylab/index.html`): its button rows top left (Kind, Variant, Instance, Light, Turn, Swing), its floor disc and backdrops, its note bottom left. The shell's bar is hidden there.
- A new recurring object gets an entry in `sheet.ts`; a new placed prop also gets a `kind()` line.
- The sheet draws only on input and while the table turns; the ride's loop never starts there.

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
