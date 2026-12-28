# The Drive: one long street, built segment by segment

A trial place in Transit hub. `../drive.ts` bundles it to `transit/dist/drive.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=drive>. The Place tray does not show it.

| Module | Holds |
|---|---|
| `map.ts` | The street, its cross streets, lanes and houses, and the heights of the land. `../../bake/drive.py` writes it; do not edit it by hand |
| `dims.ts` | Every size, the height of the ground at any place, the pieces of pavement, and the room beside a house (pure, tested) |
| `built.ts` | The built segments, 1 and 2: corners, paint, highway, car parks, roofs and terraces, where each house stands, and which sides one sees (pure, tested) |
| `green.ts` | The street trees and the boxes with bushes, and how walkers keep off them and off the terraces (pure, tested) |
| `turns.ts` | The lanes, the bus stops, the lights, and the ways off, onto and over the Drive (pure, tested) |
| `traffic.ts` | Who drives: the four lanes as rings, the side ways, and four trolleybuses (pure, tested) |
| `wires.ts` | The trolley wires between the city's posts (pure, tested) |
| `people.ts` | The walkers of the whole street; only those near the view show (pure, tested) |
| `view.ts` | The camera, with a rail along the street and up the hill |
| `hour.ts`, `time.ts` | The hour, the weather and the frame loop |
| `scene/world.ts` | Scene, camera, sun. The sharp shadows follow the view |
| `scene/grey.ts` | The greys, the cutaway (off: `SINKS`) and the parts: `shared/diorama/` with this place's sizes |
| `scene/land.ts` | The hill, streets, pavements, and the houses as boxes |
| `scene/built.ts` | The built segments: the ground, and the bodies and roofs of their houses |
| `scene/houses1.ts`, `scene/houses2.ts` | Segments 1 and 2: the colours and the front of each house |
| `scene/wall.ts` | A wall's own frame, and the pieces of a front: windows, shop fronts, awnings, tables, parasols |
| `scene/trees.ts` | The street trees, with the shared gardener |
| `scene/cars.ts` | The shared vehicles on the lanes, the light of their headlamps, and the poles of the buses |
| `scene/signals.ts` | Posts, wires, lights and the signs of the stops |
| `scene/light.ts` | All of the light, and the people's cards |
| `film.ts`, `setup.ts`, `ui/bar.ts` | Looks, page and bar |

`python3 -I transit/bake/drive.py` needs the raw files in `eastvan/bake/raw/drive/`, which are not in git.
Test: `tests/drive.test.mjs`.
