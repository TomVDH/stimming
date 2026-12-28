# Rotterdam Centraal: the hall, the square and the Weena

A place in Transit hub. `../rotterdam.ts` bundles it to `transit/dist/rotterdam.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=rotterdam>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../../bake/rotterdam.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the platforms, the stairs, the rooms under the ground, the leaning roofs (pure, tested) |
| `layer.ts` | Flat layers with any outline and any holes: the faces of soil, slabs and platforms, and their boxes for the distance field (pure, tested) |
| `hall.ts` | The corners and the faces of the hall, its skylights, its slots of light and its screen (pure, tested) |
| `glass.ts` | The folds of the glass roof, which panels are solar, and the columns' outline (pure, tested) |
| `trains.ts` | The timetable: which train uses which track, how it runs, stops and leaves (pure, tested) |
| `wires.ts` | The height of the overhead wires, and the beams that hold them (pure, tested) |
| `streets.ts` | Paint, kerbs, beds, racks, stops, signs and tram wires: where each one lies (pure, tested) |
| `ways.ts` | The ways of the cars, buses, trams and bicycles, and the junctions (pure, tested) |
| `traffic.ts` | All that drives in the streets (pure, tested) |
| `floors.ts`, `zebras.ts` | Where people walk, the stairs and doors, and the crossings (pure, tested) |
| `parked.ts`, `busy.ts` | What stands still, and how busy each hour is (pure) |
| `people.ts` | Where people board, come in and go out (pure, tested) |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/streets.ts` | Builds all that `streets.ts` holds |
| `scene/cars.ts`, `scene/buses.ts`, `scene/traffic.ts`, `scene/bikes.ts` | The shared vehicles where the traffic has them, with their riders, and the bicycles in the racks |
| `scene/ground.ts` | Soil, square, streets, the road tunnel, tram tracks and stops, the bicycle park, plain trees |
| `scene/dam.ts` | The dam with rails and sleepers, the passage under it, the platforms with their stairs, the walkway |
| `scene/trains.ts`, `scene/wires.ts` | The shared trains where the timetable has them, with their riders, and the overhead wires |
| `scene/roof.ts` | The glass roof with its beams, its columns and its glass walls |
| `scene/hall.ts` | The leaning steel, the wood under it, the two feet, the glass fronts, the offices |
| `scene/metro.ts` | The metro station and the stairs under the ground |
| `scene/office.ts` | The office block beside the station |
| `scene/light.ts` | All of the light, and the shared vehicles |
| `scene/people.ts` | The people's cards: the crowd, and those who ride |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page and bar |

`python3 -I transit/bake/rotterdam.py` needs the raw files in `eastvan/bake/raw/rotterdam/`, which are not in git.
Test: `tests/rotterdam.test.mjs`.
