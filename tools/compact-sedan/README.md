# Compact sedan: the Blender model

The source of the green compact sedan of the shared vehicles (`shared/vehicles/`, kind `compact`). Bean: `stimming-9qdv`.
No toy loads this model yet. The toys still draw the older mesh in `shared/vehicles/compact.ts`.
`shared/vehicles/car.ts` holds the code for this model's coats, lamps, cabin and rear plate. No step here writes the three levels as `compactBody()` modules yet.

## Files

| File | What |
|---|---|
| `compact-sedan.blend` | The model, saved on 2026-12-26. Blender 5.2. |
| `build/*.py` | The builders. Each one makes a group of parts from the car's lines. |
| `build/step1_assemble.py` to `step4_export.py` | The steps, in order: all parts, the wheels, the check for open edges, the export. |
| `build/step5_views.py` | Renders six orthographic views per level to `build/views/`, at 1333 px per metre. Its first line sets the look and the levels. |
| `build/arcs.json.gz` | The car's lines and its reference skin. Unpack it before a build. |
| `build/face.mjs` | Draws the sheet with the faces of the dials, the radio, the heater and the clock. |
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
