# Commercial–Broadway source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/broadway/>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../bake/map.py` writes it; do not edit it by hand |
| `dims.ts` | The street's height, the trench, every level, and where a column may stand (pure, tested) |
| `people.ts` | Who stands where (pure, tested) |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The greys, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/shapes.ts` | Shapes at an angle: bands along a line, outlines, bars, glass walls, round roofs, train cars |
| `scene/land.ts` | Soil, trench, streets, bridges, buildings |
| `scene/rail.ts` | The guideway, the tracks in the trench, and trains as plain boxes |
| `scene/station.ts` | Both stations |
| `scene/light.ts` | All of the light, and the people |
| `time.ts` | The hour and the frame loop |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page, bar and Dev rows |

`python3 broadway/bake/map.py` needs the raw files in `eastvan/bake/raw/`, which are not in git.
Test: `tests/broadway.test.mjs`.
