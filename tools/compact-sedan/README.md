# Compact sedan: the Blender model

The source of the green compact sedan of the shared vehicles (`shared/vehicles/`, kind `compact`). Bean: `stimming-9qdv`.
The model is now a project of its own in Tom's Proton Drive (its studio and engine sound are in `carstudio/`), so `compact-sedan.blend` and the builders here are the state of 2026-12-26.
The toys draw level 1 of the newer export of 2026-12-28, 15:53 (sharper tail, worn tan cabin, parts below the car, and a lip over the dials that tilts up): step 6 packs it as `shared/vehicles/compactnear/level1.js`, and `shared/vehicles/car.ts` loads that file on a page with the rare car.
`shared/vehicles/car.ts` holds the code for this model's coats, lamps, cabin and rear plate. The older mesh in `shared/vehicles/compact.ts` is what the car has when the file does not load.

## Files

| File | What |
|---|---|
| `compact-sedan.blend` | The model, saved on 2026-12-26. Blender 5.2. |
| `build/*.py` | The builders. Each one makes a group of parts from the car's lines. |
| `build/step1_assemble.py` to `step4_export.py` | The steps, in order: all parts, the wheels, the check for open edges, the export. |
| `build/step5_views.py` | Renders six orthographic views per level to `build/views/`, at 1333 px per metre. Its first line sets the look and the levels. |
| `build/arcs.json.gz` | The car's lines and its reference skin. Unpack it before a build. |
| `build/face.mjs` | Draws the sheet with the faces of the dials, the radio, the heater and the clock. |
| `build/hide.mjs` | Draws the leather of the seats: its grain, and its shade and roughness. |
| `build/step6_module.mjs` | Packs the levels for the shared vehicles. `node step6_module.mjs` writes level 1; `node step6_module.mjs 0 1 2 --out <folder>` writes all three. It stops when a corner moves by more than half a step. |
| `compact-sedan-miniature.glb` | The car for far cameras: 12,863 triangles, plain colours, a placeholder cabin and four separate wheels. No toy loads it yet. |
| `mr/` | The measured lines of the mirror and the grille. |

## Collections in the file

| Collection | What |
|---|---|
| `panels`, `panels LoD 1`, `panels LoD 2` | The body, the lamps, the glass and the cabin, in three levels of detail. |
| `wheels`, `wheels LoD 1`, `wheels LoD 2` | The four wheels, in three levels. |
| `old parts, to redo` | Parts of the first model that have no new version yet. |

## Rules of the model

- Axes: x runs forward, y to the left, z up. One unit is one metre.
- Each part is half a car. A Mirror modifier makes the other half. A part with the property `whole` has no mirror.
- Each level has 0 open edges and 0 edges with more than two faces.
- The panel `body side and roof` is one closed body. Its inner skin is the lining of the roof and the pillars.
- Only the finest level has the small parts of the cabin: buttons, knobs, slats and seams.

## A build

The builders run inside Blender, one step after the other, with `BOX` set to the `build` folder.
Step 1 also reads `tag.json`, the triangles of the first model. That file is not here: the collection `old parts, to redo` in the Blender file holds its result.
Step 6 reads what step 4 wrote, the pictures of `face.mjs` and `hide.mjs`, `arcs.json`, and `tag.json` with `gone.json` (the first model's triangles that have no new part yet, and the single ones to drop). The last two are not here.
Level 1 is 5.3 MB: 214,874 triangles for the body and 11,800 for one wheel. Levels 0 and 2 are 10.8 MB and 1.4 MB; they are not in the repository.
