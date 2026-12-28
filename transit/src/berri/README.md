# Berri-UQAM: three metro lines under one corner

A trial place in Transit hub. `../berri.ts` bundles it to `transit/dist/berri.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=berri>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map, the ground and the roofs. `../../bake/berri.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the rooms as boxes of air (`AIR`), the soil over a point (`soilAt()`), which ground sinks (`sinks()`), tracks, platforms, columns (pure, tested) |
| `people.ts` | Who stands in the place (pure, tested) |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/land.ts` | The soil without its rooms, the ground that sinks, the streets |
| `scene/station.ts` | Walls, platforms, tracks for rubber tyres, columns, the bench in the hall |
| `scene/houses.ts` | Houses as plain blocks, the church tower, trees |
| `scene/boxes.ts` | Trains and cars as plain boxes |
| `scene/light.ts` | All of the light, and the people's cards |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page and bar |

x runs down rue Berri to the south-east and z to the south-west, so the kit's front is rue Saint-Denis.
To add a room or a corridor, add a box to `AIR`. The soil and its cut faces follow.
`python3 -I transit/bake/berri.py` needs the raw files in `eastvan/bake/raw/montreal/`, which are not in git.
Test: `tests/berri.test.mjs`.
