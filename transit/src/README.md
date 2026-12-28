# Transit hub source

TypeScript. `tools/build.mjs` makes one bundle a place in `../dist/`: `main.js` picks the place, `hub.js` is Classic, the Belgian one, `broadway.js` is Vancouver, and `brussels.js` is Brussels. `index.html` loads `main.js`, and that loads one place only.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts`, `place.ts` | The start: which place opens, and the list of places (`place.ts` is pure and tested). A lost connection gets two more tries |
| `tray.ts`, `icons.ts` | The tray of places in the bar, the way from one place to the next, and each place's icon |
| `bar.ts` | The bar of every place: the tray, the Settings and all Dev rows. Each place calls it once from its `ui/bar.ts` |
| `broadway/`, `broadway.ts` | The Vancouver place, with its own [README](broadway/README.md) |
| `brussels/`, `brussels.ts` | The Brussels place, with its own [README](brussels/README.md) |
| `mechelen/`, `waterfront/`, `antwerp/`, `cologne/`, `rotterdam/` | More places, each with its own README and its bundle's `.ts` beside this file |
| `montreal/`, `montreal.ts` | Gare Centrale in Montréal, with its own [README](montreal/README.md) |
| `berri/`, `berri.ts` | Berri-UQAM in Montréal, a trial place, with its own [README](berri/README.md) |
| `drive/`, `drive.ts` | The Drive, a trial place, with its own [README](drive/README.md) |
| `lines.ts`, `shapes.ts` | Lines on a map (pure, tested), and shapes at an angle, for a place from a map |
| `indexBlock.ts` | Commercial–Broadway, Brussels and Mechelen reuse identical corners after the rays read the original triangles. The shapes, colours and face order stay the same. |
| `ways.ts`, `sight.ts` | Ways for road vehicles, metre by metre, and what a driver sees there, for a place from a map (pure). Mechelen and Brussels use them |
| `boards.ts` | What a board, a screen and a road sign are, for any place (pure). Brussels and Mechelen use it |
| `junctions.ts`, `driving.ts` | Who may drive through a junction, and how all follow each other, for a place from a map (pure). Brussels and Rotterdam use them |
| `crossings.ts` | Zebra crossings for a place from a map: who may go, and who stops (pure, tested). Brussels and Mechelen use it |
| `trolley.ts` | Trolley wires for a place from a map: the cross wires between posts, the pair over a lane, and where a bus's poles reach it (pure, tested). Vancouver Waterfront uses it |
| `hub.ts` | Classic: boot, through `shared/diorama/boot.ts`. All modules below are its own |
| `setup.ts` | The page: `shared/diorama/stage.ts` |
| `dims.ts` | Every size of the hub (pure, tested) |
| `saved.ts` | Moves the saved values of renamed Dev rows (pure, tested) |
| `view.ts`, `loop.ts` | The camera's numbers for the shared view, and what moves in a frame for the shared loop (`shared/diorama/`) |
| `conditions.ts`, `weather.ts` | The weather state (pure), and the hub's weather |
| `detail.ts` | The three levels of detail, which one a place starts with, and their row in the Settings (pure, tested) |
| `hours.ts` | The hours to pick from, the running day, and their row in the Settings, for each place (pure) |
| `skies.ts` | The weather to pick from, and its row in the Settings, for each place |
| `time.ts` | The hour, for `shared/diorama/day.ts`: when the streets fill, and what the clocks and lamps need |
| `film.ts` | The shared Film over the finished frame |
| `focus.ts` | The floors that a close view can look at (pure, tested) |
| `scene/world.ts` | Scene, camera, lights |
| `scene/lit.ts`, `scene/wet.ts` | The light's parts, and the rain with the street's mirror: `shared/diorama/` with the hub's sizes |
| `scene/lamps.ts` | The night's lamps: arms on the tram poles, platform posts, the avenue's underpass |
| `scene/grade.ts` | The shared Colour grade as the last step of every material |
| `scene/light.ts` | The traced shadows and mirrors, and the light on every material: `shared/diorama/` with the hub's sizes |
| `scene/grey.ts` | The block's parts, curbs, cutaway and surfaces: `shared/diorama/` with the hub's sizes |
| `scene/build.ts` | The block, level by level |
| `scene/square.ts` | The station square: ground, roundabout, soil |
| `scene/stops.ts` | The square's bus stops: marks, shelters, poles |
| `scene/park.ts` | The park: lawns, the knoll, flowers, trees |
| `scene/rails.ts` | The two rails of a track, straight or in a bend |
| `switches.ts` | The crossover and the siding: their ways, switches and signals (pure, tested) |
| `yard.ts` | Who holds the blades, and the shunter with the IC's third coach (pure, tested) |
| `scene/switches.ts` | The station's rails: blades that move, frogs, check rails, motors, small signals |
| `lanes.ts` | The lanes, the turning tram tracks, and where they meet (pure, tested) |
| `moves.ts` | How each kind of road vehicle moves, for both places (pure) |
| `traffic.ts` | Road traffic: lights, followers and the give-way rule (pure, tested) |
| `rail.ts` | The timetable of trams, trains and subway (pure, tested) |
| `zebras.ts` | The crossings: who walks where, and which lanes and tracks lie on them (pure, tested) |
| `routes.ts` | The hub's floors, walls and flights, for `shared/diorama/routes.ts` (pure, tested) |
| `crowd.ts` | The hub's stops and gates, for `shared/diorama/crowd.ts` (pure, tested) |
| `scene/people.ts` | The crowd, the riders and the cyclists on the cards of `shared/diorama/people.ts` |
| `scene/traffic.ts` | The road vehicles: place, the buses, bus riders |
| `scene/buses.ts` | The city bus and the bendy bus of any place, on their springs. Brussels and Mechelen use it |
| `scene/boards.ts` | Draws the boards, the screens and the road signs of `boards.ts` as flat shapes. Brussels and Mechelen use it |
| `scene/riders.ts` | Who rides in the trains, the trams and the buses of any place. Brussels and Mechelen use it |
| `scene/cars.ts` | The cars and vans of both places: the shared cars with paint, lamps and springs |
| `scene/trolley.ts` | The same wires as parts, and the place of a bus's poles |
| `scene/coaches.ts` | The North American trolleybuses of any place, with their poles and their riders. Vancouver Waterfront uses it |
| `scene/heads.ts` | The heads of North American traffic lights, for any place. Vancouver Waterfront uses it |
| `scene/rail.ts` | The trams, trains and subway: place, moving copies, riders |
| `scene/vehicles.ts` | The shared vehicles (`shared/vehicles/`), with the block's fade and its cut |
| `scene/wires.ts` | The overhead wires, their poles and gantries |
| `scene/signals.ts` | Traffic lights at the crossroads, and stop lines |
| `ui/bar.ts` | The hub's bar, through `bar.ts` |

## Checks

- Strict TypeScript. Run `npm run check` from the repo root.
- `tests/transit-place.test.mjs` tests `place.ts`; `tests/broadway.test.mjs` tests `broadway/`; `tests/brussels.test.mjs` tests `brussels/` and `lines.ts`, and `tests/brussels-streets.test.mjs` its cars, buses and trams, and `tests/brussels-people.test.mjs` its people; `tests/transit-dims.test.mjs` tests `dims.ts`; `tests/transit-saved.test.mjs` tests `saved.ts`; `tests/transit-traffic.test.mjs` tests `lanes.ts` and `traffic.ts`; `tests/transit-rail.test.mjs` tests `rail.ts`; `tests/transit-focus.test.mjs` tests `focus.ts`; `tests/diorama.test.mjs` tests the field and the parts in `shared/diorama/`; `tests/transit-switches.test.mjs` tests `switches.ts`; `tests/transit-yard.test.mjs` tests `yard.ts`; `tests/transit-crowd.test.mjs` tests `routes.ts`, `zebras.ts` and `crowd.ts`.
