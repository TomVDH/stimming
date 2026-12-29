# Mechelen: the station as planned for 2030

A place in Transit hub. `../mechelen.ts` bundles it to `transit/dist/mechelen.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=mechelen>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../../bake/mechelen.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the rooms under the ground, the slanted road, the bus stops, the stairs, the roof's wave (pure, tested) |
| `trains.ts` | The timetable of the twelve tracks (pure, tested) |
| `lanes.ts` | The ways of the buses, and where they give way (pure, tested) |
| `buses.ts` | The buses' timetable and drivers (pure, tested) |
| `streets.ts` | The lanes of the cars, their lights, and where they give way (pure, tested) |
| `cars.ts` | The cars' drivers and the clock of the traffic lights (pure, tested) |
| `paths.ts` | The cycle paths, the ramp and the ways of the cyclists (pure, tested) |
| `cyclists.ts` | The cyclists: where they ride, wait and walk (pure, tested) |
| `columns.ts` | The columns in the hall and below it (pure) |
| `green.ts` | The city square: the water jets, trees, beds, cycle paths, road paint, terraces, the monument's piers (pure, tested) |
| `signs.ts` | Where each sign hangs or stands, and what it shows (pure, tested) |
| `bikes.ts` | The parked bicycles in the racks, and which model an eye needs (pure, tested) |
| `wires.ts` | How high the overhead wires hang, and where masts and beams hold them (pure, tested) |
| `lamps.ts` | Where the lamp posts and the strips of light are (pure, tested) |
| `zebras.ts` | Where the 24 crossings lie, and their paint (pure, tested). Who may go is in `../crossings.ts` |
| `floors.ts` | Where people can walk, and the ways over all floors (pure, tested) |
| `houses.ts` | What each house looks like, by its place in `map.ts` (pure, tested) |
| `busy.ts`, `hour.ts` | How busy each hour is (pure, tested), and the hour that the page opens at |
| `people.ts` | The crowd: where it boards, comes in and goes out (pure, tested) |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The colours, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/ground.ts` | Soil, streets, squares, bus station, car park, office |
| `scene/houses.ts` | The houses on the block and in the town behind: walls, roofs, windows and shops |
| `scene/town.ts` | The ground and the trees of the town behind |
| `scene/fountain.ts` | The water jets, on the shared fountain |
| `scene/square.ts` | Builds what `green.ts` has |
| `scene/signs.ts` | The signs, drawn by `../scene/boards.ts` |
| `scene/bikes.ts` | The racks and the parked bicycles, on the shared models |
| `scene/wires.ts` | The masts, the beams, the arms and the wires |
| `scene/lamps.ts` | The posts with their heads, on the shared lamps, and the strips |
| `scene/station.ts` | The deck, tracks, platforms, stairs, the hall, the bicycles' level, the Tangent |
| `scene/trains.ts` | The shared trains where the timetable has them. Who rides is in `../scene/riders.ts` |
| `scene/buses.ts` | The buses where the timetable has them, on `../scene/buses.ts` |
| `scene/cars.ts` | The shared cars where the traffic has them, the parked front row, the traffic lights |
| `scene/cyclists.ts` | The shared bicycle for each cyclist, and the rider on it |
| `scene/crossings.ts` | The white bars of the crossings |
| `scene/people.ts` | The people's cards |
| `scene/roof.ts` | The wave roof, its arches and its clear walls |
| `scene/light.ts` | All of the light, and the shared vehicles |
| `time.ts` | The hour and the frame loop |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page, bar and Dev rows |

`python3 -I transit/bake/mechelen.py` needs the raw files in `eastvan/bake/raw/mechelen/`, which are not in git.
Tests: `tests/mechelen.test.mjs` and `tests/mechelen-people.test.mjs`.
