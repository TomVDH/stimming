# Antwerp: Centraal station and Koningin Astridplein

A place in Transit hub. `../antwerp.ts` bundles it to `transit/dist/antwerp.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=antwerp>.
x runs along the tracks to the south, and z to the west. So the west side is the front of the block, and the zoo lies at the back.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../../bake/antwerp.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the rooms under the street, the openings, the stairs, the train hall, the dome and the towers (pure, tested) |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/ground.ts` | Soil with every room cut out, garage, roads, tram tracks, square, houses, plain trees |
| `scene/metro.ts` | The two tram stations, Astrid and Diamant, and their tunnels |
| `scene/station.ts` | The station's floors, rails, platforms, stairs, shops and columns |
| `scene/building.ts` | The stone building: wings, dome, towers |
| `scene/hall.ts` | The iron train hall: arches, roof, glass walls, south front |
| `scene/light.ts` | All of the light |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page and bar |

`python3 -I transit/bake/antwerp.py` needs the raw files in `eastvan/bake/raw/antwerp/`, which are not in git.
Test: `tests/antwerp.test.mjs`.
