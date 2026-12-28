# Vancouver Waterfront: the old station, the yard and the ferry

A place in Transit hub. `../waterfront.ts` bundles it to `transit/dist/waterfront.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=waterfront>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../../bake/waterfront.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the street's height at a point, the wall behind it, the stairs, the docks (pure, tested) |
| `people.ts` | Who stands in the place (pure, tested) |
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
| `scene/boxes.ts` | Buses and cars as plain boxes |
| `scene/light.ts` | All of the light, and the people's cards |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page and bar |

`python3 -I transit/bake/waterfront.py` needs the raw files in `eastvan/bake/raw/waterfront/`, which are not in git.
Test: `tests/waterfront.test.mjs`.
