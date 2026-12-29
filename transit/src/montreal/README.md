# Montréal: Gare Centrale under its hill

A place in Transit hub. `../montreal.ts` bundles it to `transit/dist/montreal.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=montreal>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map, and the hill's heights. `../../bake/montreal.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the hill at a point, what lies over the tracks there (`layer()`), the ways of the trains, the viaduct (pure, tested) |
| `people.ts` | Who stands in the place (pure, tested) |
| `trains.ts` | The timetable of all trains (pure, tested) |
| `wires.ts` | Where the wires, portals and hangers of the light trains are (pure, tested) |
| `busy.ts` | How busy the tracks are at each hour (pure) |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/land.ts` | The soil up to the tracks, the lid over their room, the strip that sinks, the metro's tunnel, the streets |
| `scene/station.ts` | The viaduct, the room's back wall and columns, sleepers, rails and platforms |
| `scene/trains.ts` | The trains on their tracks, and who rides in them |
| `scene/wires.ts` | The overhead wires |
| `scene/people.ts` | The people's cards |
| `roof.ts` | The plan of the roof garden on the concrete block (pure, tested) |
| `scene/fronts.ts` | Rows of windows and ribs on the walls of any outline |
| `scene/hall.ts` | The station hall, its long room and its stairs |
| `scene/concrete.ts` | The concrete block and its garden |
| `scene/houses.ts` | The offices, the hotel, the tower, the house over the viaduct, the bus shelters, plain trees |
| `scene/boxes.ts` | Cars as plain boxes |
| `scene/light.ts` | All of the light |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page and bar |

x runs up the hill to the north-west and z to the north-east, so the kit's front is the side of boulevard Robert-Bourassa.
`python3 -I transit/bake/montreal.py` needs the raw files in `eastvan/bake/raw/montreal/`, which are not in git.
Test: `tests/montreal.test.mjs`.
