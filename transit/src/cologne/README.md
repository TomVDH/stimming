# Cologne: the main station, the cathedral and the bridge

A place in Transit hub. `../cologne.ts` bundles it to `transit/dist/cologne.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=cologne>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../../bake/cologne.py` writes it; do not edit it by hand |
| `dims.ts` | Every level, the ground's height at a point, the stairs, the old hall, the peaks, the cathedral, the bridge (pure, tested) |
| `people.ts` | Who stands in the place (pure, tested) |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/land.ts` | Soil, quay, roads, car parks, grass, the terrace and its stairs. `raised()` makes a deck that streets run under |
| `scene/station.ts` | The viaduct, rails and platforms, and the Stadtbahn below |
| `scene/hall.ts` | The old arched hall, the flat roofs beside it, the glass peaks |
| `scene/houses.ts` | The entrance hall, the houses, plain trees |
| `scene/bridge.ts` | The river, the bridge's first steel, the two kings |
| `scene/cathedral.ts` | The cathedral as plain mass, and the floor plan that stays when it sinks |
| `scene/boxes.ts` | Trains and cars as plain boxes |
| `scene/light.ts` | All of the light, and the people's cards |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page and bar |

x runs to the west and z to the north, so the kit's front is the north side and the cathedral is a back wall.
`python3 -I transit/bake/cologne.py` needs the raw file in `eastvan/bake/raw/cologne/`, which is not in git.
Test: `tests/cologne.test.mjs`.
