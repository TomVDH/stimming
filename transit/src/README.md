# Transit hub source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | Boot, visibility, resize, lost context |
| `setup.ts`, `state.ts` | Stage, canvas, renderer, intro; the frame loop's state |
| `dims.ts` | Every size of the hub (pure, tested) |
| `view.ts`, `input.ts`, `loop.ts` | Camera: turn, tilt, zoom; the hand and the keys; frame loop |
| `focus.ts` | What a close view looks at (pure, tested) |
| `field.ts` | The distance field of the big boxes (pure, tested) |
| `scene/world.ts` | Scene, camera, lights |
| `scene/light.ts` | Bounced light and traced sun shadows, on every lit material |
| `scene/grey.ts` | The part lists, one mesh a kind, and the shader cuts |
| `scene/skin.ts` | The block's materials, one surface a tone |
| `scene/build.ts` | The block, level by level |
| `scene/square.ts` | The station square: ground, roundabout, soil |
| `scene/stops.ts` | The square's bus stops: marks, shelters, poles |
| `scene/park.ts` | The park: lawns, the knoll, flowers, trees |
| `scene/rails.ts` | The two rails of a track, straight or in a bend |
| `switches.ts` | The crossover and the siding: their ways and switches (pure, tested) |
| `scene/switches.ts` | The station's rails: blades, frogs, check rails, motors |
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
| `scene/kit.ts` | The vehicle kit: paints, glass, lamps, door leaves, curved skins |
| `scene/hull.ts` | The hull: side wall, roof bend, rounded nose |
| `scene/bus.ts` | The city bus and the bendy bus |
| `scene/subway.ts` | The subway car |
| `scene/tram.ts` | The tram's three kinds of part |
| `scene/train.ts` | The train's cab car and middle car |
| `scene/panto.ts` | The pantograph of the trams and the trains |
| `scene/wires.ts` | The overhead wires, their poles and gantries |
| `scene/signals.ts` | Traffic lights at the crossroads, and stop lines |
| `scene/cut.ts` | Which walls open, and how fast |
| `ui/bar.ts` | Bar, Settings and Dev rows |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
- `tests/transit-dims.test.mjs` tests `dims.ts`; `tests/transit-traffic.test.mjs` tests `lanes.ts` and `traffic.ts`; `tests/transit-rail.test.mjs` tests `rail.ts`; `tests/transit-focus.test.mjs` tests `focus.ts`; `tests/transit-field.test.mjs` tests `field.ts`; `tests/transit-switches.test.mjs` tests `switches.ts`; `tests/transit-crowd.test.mjs` tests `routes.ts`, `zebras.ts` and `crowd.ts`.
