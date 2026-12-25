# Transit hub source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Boot, visibility, resize, lost context |
| `setup.ts`, `state.ts` | Stage, canvas, renderer, intro; the frame loop's state |
| `dims.ts` | Every size of the hub (pure, tested) |
| `saved.ts` | Moves the saved values of renamed Dev rows (pure, tested) |
| `view.ts`, `input.ts`, `loop.ts` | Camera: turn, tilt, zoom; the hand and the keys; frame loop |
| `conditions.ts`, `weather.ts` | The weather state (pure), and how it changes |
| `time.ts` | The hour: the sun, the sky's light, the lamps and the exposure |
| `film.ts` | The shared Film over the finished frame |
| `focus.ts` | What a close view looks at (pure, tested) |
| `field.ts` | The distance field of the big boxes (pure, tested) |
| `scene/world.ts` | Scene, camera, lights |
| `scene/rain.ts`, `scene/puddle.ts` | The drops, and the view that a wet street mirrors |
| `scene/lamps.ts` | The night's lamps: arms on the tram poles, platform posts, the avenue's underpass |
| `scene/folk.ts` | The people's shadows as rays |
| `scene/grade.ts` | The shared Colour grade as the last step of every material |
| `scene/light.ts` | Bounced light and traced sun shadows, on every lit material |
| `scene/grey.ts` | The part lists, one mesh a kind, and the shader cuts |
| `scene/skin.ts` | The block's materials, one surface a tone |
| `scene/build.ts` | The block, level by level |
| `scene/square.ts` | The station square: ground, roundabout, soil |
| `scene/stops.ts` | The square's bus stops: marks, shelters, poles |
| `scene/park.ts` | The park: lawns, the knoll, flowers, trees |
| `scene/rails.ts` | The two rails of a track, straight or in a bend |
| `switches.ts` | The crossover and the siding: their ways, switches and signals (pure, tested) |
| `yard.ts` | Who holds the blades, and the shunter with the IC's third coach (pure, tested) |
| `scene/switches.ts` | The station's rails: blades that move, frogs, check rails, motors, small signals |
| `lanes.ts` | The lanes, the turning tram tracks, and where they meet (pure, tested) |
| `traffic.ts` | Road traffic: lights, followers and the give-way rule (pure, tested) |
| `rail.ts` | The timetable of trams, trains and subway (pure, tested) |
| `zebras.ts` | The crossings: who walks where, and which lanes and tracks lie on them (pure, tested) |
| `routes.ts` | Floors, walls and the quickest way (pure, tested) |
| `crowd.ts` | The people: come in, wait, board, get off (pure, tested) |
| `scene/people.ts` | The shared silhouettes: cards, ink, shadow |
| `scene/traffic.ts` | The road vehicles: place, the buses, bus riders |
| `scene/cars.ts` | The cars and vans: the shared cars with paint, lamps and springs |
| `scene/rail.ts` | The trams, trains and subway: place, moving copies, riders |
| `scene/vehicles.ts` | The shared vehicles (`shared/vehicles/`), with the block's fade and its cut |
| `scene/wires.ts` | The overhead wires, their poles and gantries |
| `scene/signals.ts` | Traffic lights at the crossroads, and stop lines |
| `scene/cut.ts` | Which walls open, and how fast |
| `ui/bar.ts` | Bar, Settings and Dev rows |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
- `tests/transit-dims.test.mjs` tests `dims.ts`; `tests/transit-saved.test.mjs` tests `saved.ts`; `tests/transit-traffic.test.mjs` tests `lanes.ts` and `traffic.ts`; `tests/transit-rail.test.mjs` tests `rail.ts`; `tests/transit-focus.test.mjs` tests `focus.ts`; `tests/transit-field.test.mjs` tests `field.ts`; `tests/transit-switches.test.mjs` tests `switches.ts`; `tests/transit-yard.test.mjs` tests `yard.ts`; `tests/transit-crowd.test.mjs` tests `routes.ts`, `zebras.ts` and `crowd.ts`.
