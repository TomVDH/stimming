# The Drive: a grey test strip of one long street

A trial place in Transit hub. `../drive.ts` bundles it to `transit/dist/drive.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=drive>. The Place tray does not show it.

| Module | Holds |
|---|---|
| `map.ts` | The street, its cross streets, lanes and houses. `../../bake/drive.py` writes it; do not edit it by hand |
| `dims.ts` | Every size, the pieces of pavement, and the room beside a house (pure, tested) |
| `traffic.ts` | The four lanes as rings, their cars and two trolleybuses with their stops (pure, tested) |
| `people.ts` | The walkers of the whole street; only those near the view show (pure, tested) |
| `view.ts` | The camera, with a rail along the street |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun. The sharp shadows follow the view |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/land.ts` | Soil, streets, pavements, and the houses as boxes |
| `scene/cars.ts` | The shared vehicles on the lanes |
| `scene/light.ts` | All of the light, and the people's cards |
| `film.ts`, `setup.ts`, `ui/bar.ts` | Looks, page and bar |

`python3 -I transit/bake/drive.py` needs the raw files in `eastvan/bake/raw/osm/`, which are not in git.
Test: `tests/drive.test.mjs`.
