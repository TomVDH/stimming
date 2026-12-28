# Vancouver Waterfront: the old station, the yard and the ferry

A place in Transit hub. `../waterfront.ts` bundles it to `transit/dist/waterfront.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=waterfront>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../../bake/waterfront.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the street's height at a point, the wall behind it, the stairs, the docks (pure, tested) |
| `lanes.ts` | The lanes of the three streets, the crossings' places, the bus stops and the bus routes (pure, tested) |
| `traffic.ts` | The cars and the trolleybuses: the lights, who drives where, the stops (pure, tested) |
| `parking.ts` | The parked cars and their bays (pure, tested) |
| `wires.ts` | The street poles, the cross wires and the line over each lane of the trolleybuses, on `../trolley.ts` (pure, tested) |
| `lamps.ts` | Where the lamps hang: street poles, posts and roofs (pure, tested) |
| `stops.ts` | The kerb, the doors and the sign at each bus stop (pure, tested) |
| `zebras.ts` | The three crossings, and which lanes lie on them (pure, tested) |
| `floors.ts` | Where people can walk, and the stairs and doors between the floors (pure, tested) |
| `people.ts` | The crowd: where people board, get off, come in and go out (pure, tested) |
| `busy.ts` | How many people and cars each hour brings (pure, tested) |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/drape.ts` | Sheets that lie on the sloping street |
| `scene/land.ts` | Soil, streets, yard, shore, the harbour's bed, houses, plain trees |
| `scene/water.ts` | The harbour's surface, on the kit's Block water |
| `scene/station.ts` | Rails, platforms, plaza, the hall over the tracks, the old station, the walkway |
| `scene/pier.ts` | The floating pier, with a ledge on both sides of each dock |
| `ferry.ts` | The ferry's timetable (pure, tested) |
| `scene/ferry.ts` | The two ferries: the shared model where the timetable has it |
| `trains.ts` | The SkyTrain's turn, the commuter train by the hour, the yard's locomotive (pure, tested) |
| `scene/trains.ts` | All the trains on their tracks, and the wagons that stand in the yard |
| `scene/cars.ts` | The cars and the trolleybuses where the traffic has them, and the parked cars |
| `scene/corner.ts` | Lane marks, round kerbs, crossings, the traffic lights, and the signs at the stops |
| `scene/wires.ts` | The street poles and the trolley wires |
| `scene/lamps.ts` | The arms, posts, heads and glowing faces of the lamps, on the kit's lamps |
| `scene/people.ts` | The people's cards, and who rides |
| `scene/light.ts` | All of the light, and the shared vehicles |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page and bar |

`python3 -I transit/bake/waterfront.py` needs the raw files in `eastvan/bake/raw/waterfront/`, which are not in git.
Tests: `tests/waterfront.test.mjs`, `tests/waterfront-street.test.mjs`.
