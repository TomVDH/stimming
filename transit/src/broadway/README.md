# Vancouver: the Commercial–Broadway block

A place in Transit hub. `../broadway.ts` bundles it to `transit/dist/broadway.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=vancouver>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../bake/map.py` writes it; do not edit it by hand |
| `ridge.ts` | The outlines of the mountains. `../bake/ridge.py` writes them; do not edit them by hand |
| `downtown.ts` | The outline of downtown's towers. `../bake/downtown.py` writes it; do not edit it by hand |
| `dims.ts` | The street's height, the trench, every level, and where a column may stand (pure, tested) |
| `trains.ts` | The timetable of the four tracks (pure, tested) |
| `busy.ts`, `hour.ts` | How many people and cars each hour brings (pure, tested), and the hour that the viewer chose |
| `lamps.ts` | Where the lamps hang, on the posts and under the roofs (pure, tested) |
| `theatre.ts` | Where the theatre's front stands on Broadway (pure, tested) |
| `freight.ts` | The freight train: its make-up, when it comes, and where each wagon stands (pure, tested) |
| `lanes.ts` | The lanes from the map's lane tags, the ways through the corner, the bus routes, and where two ways share or join a lane (pure, tested) |
| `traffic.ts` | The cars and the buses: the lights, the mix, who drives where, the stops (pure, tested) |
| `wires.ts` | The trolley wires: the posts, the cross wires, the line over each route, and where the poles reach it (pure, tested) |
| `green.ts` | Where trees, shrubs and undergrowth stand, and the shape of the banks (pure, tested) |
| `zebras.ts` | The four crossings, and which ways of the cars lie on them (pure, tested) |
| `routes.ts` | Where people can walk: eight floors, their walls, the stairs and the ramps (pure, tested) |
| `store.ts` | The drugstore under the guideway, the station's front beside it, and what is left of the station houses at street level (pure, tested) |
| `south.ts` | The market's own grid, and the south lobby with its stairs (pure, tested) |
| `carpark.ts` | The market's car park: ground, bays, islands, plants, and which bays hold a car (pure, tested) |
| `gates.ts` | The rows of fare gates, their lanes, and who takes which one (pure, tested) |
| `people.ts` | The crowd: the stops, the gates and how many get off (pure, tested) |
| `scene/world.ts` | Scene, camera, sun |
| `scene/ridge.ts` | The mountains behind the block, on the kit's Far ridge |
| `scene/grey.ts` | The colours, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/shapes.ts` | Shapes at an angle: bands along a line, outlines, bars, glass walls, round roofs |
| `scene/land.ts` | Soil, trench, streets, bridges |
| `scene/garden.ts` | The plants, with the shared trees |
| `scene/buildings.ts` | The buildings: a look for each, shop fronts, windows, roofs |
| `scene/gates.ts` | The fare gates: cabinets, paddles that open, glass, beams |
| `scene/market.ts` | The big market beside the upper station |
| `scene/carpark.ts` | The car park's ground, paint, kerbs and lamp posts |
| `scene/lobby.ts` | The station's south lobby under the platforms |
| `scene/store.ts` | The drugstore and the station's front |
| `scene/theatre.ts` | The theatre's front: the arch, the upright sign, the marquee, the awnings |
| `scene/rail.ts` | The guideway and the tracks in the trench |
| `scene/trains.ts` | The metro trains, where the timetable has them |
| `scene/freight.ts` | The freight train and its containers, where the timetable has them |
| `scene/corner.ts` | Round kerbs, red bus lanes, lane marks, crossings, and the lights |
| `scene/cars.ts` | The cars, where the traffic has them, and the parked ones |
| `scene/buses.ts` | The buses, and the poles of the trolleybuses |
| `scene/people.ts` | The people's cards, and who rides |
| `scene/lamps.ts` | The lamps, with the shared diorama lamps |
| `scene/wires.ts` | The posts, the wires and the signs at the stops |
| `scene/station.ts` | Both stations |
| `scene/light.ts` | All of the light, and the shared vehicles |
| `time.ts` | The hour and the frame loop |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page, bar and Dev rows |

`python3 transit/bake/map.py` needs the raw files in `eastvan/bake/raw/`, which are not in git.
Test: `tests/broadway.test.mjs`.
