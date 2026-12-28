# Antwerp: Centraal station and Koningin Astridplein

A place in Transit hub. `../antwerp.ts` bundles it to `transit/dist/antwerp.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=antwerp>.
x runs along the tracks to the south, and z to the west. So the west side is the front of the block, and the zoo lies at the back.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../../bake/antwerp.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the rooms under the street, the openings, the stairs, the train hall, the dome and the towers (pure, tested) |
| `trains.ts` | The timetable of the fourteen tracks (pure, tested) |
| `trams.ts` | The lines of the trams, their stops, and how they drive (pure, tested) |
| `buses.ts` | The ways of the buses, their stops, and how they drive (pure, tested) |
| `cars.ts` | The ways of the cars, and how they drive (pure, tested) |
| `cyclists.ts` | The ways of the cyclists, and how they ride (pure, tested) |
| `passes.ts` | Where the ways in the street meet, and who goes first (pure, tested) |
| `traffic.ts` | All in the streets, and the trams below, in one step (pure, tested) |
| `busy.ts` | How many trains, trams, buses, cars and cyclists run at each hour (pure) |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/ground.ts` | Soil with every room cut out, garage, roads, tram tracks, square, houses, plain trees |
| `scene/metro.ts` | The two tram stations, Astrid and Diamant, and their tunnels |
| `scene/station.ts` | The station's floors, rails, platforms, stairs, lifts, shops, brick walls and columns |
| `scene/building.ts` | The stone building: wings, the front at the square, the two gates, the towers |
| `scene/stone.ts` | Pieces of stonework on a wall that faces any way: windows, arches, rings, balustrades |
| `scene/dome.ts` | The dome with its half-round windows, ribs and lantern |
| `scene/inside.ts` | The hall under the dome: ceilings, wide stair, the wall with the clock, the glass fan to the train hall |
| `scene/hall.ts` | The iron train hall: great and light arches, lattice beams, clear roof, glass walls, south front |
| `scene/square.ts` | Road paint, tram platforms, shelters, the green, lanterns, racks |
| `scene/fronts.ts` | The houses on the east side and at the tram street |
| `scene/trains.ts` | The shared trains where the timetable has them |
| `scene/trams.ts` | The shared trams where the timetable has them |
| `scene/buses.ts` | The shared buses where the traffic has them |
| `scene/cars.ts` | The shared cars where the traffic has them |
| `scene/cyclists.ts` | The cyclists, and the bicycles in the racks |
| `scene/people.ts` | The people's cards. Only the cyclists use them yet |
| `scene/light.ts` | All of the light |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page and bar |

`python3 -I transit/bake/antwerp.py` needs the raw files in `eastvan/bake/raw/antwerp/`, which are not in git.
Test: `tests/antwerp.test.mjs`.
