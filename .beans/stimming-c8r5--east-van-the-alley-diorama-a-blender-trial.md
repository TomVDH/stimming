---
# stimming-c8r5
title: 'East Van: the alley diorama, a Blender trial'
status: in-progress
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-25T08:57:19Z
updated_at: 2026-12-25T19:04:42Z
parent: stimming-fyt4
---

Tom, 2026-12-25: "let's try with blender first here for the heck of it". The three.js version waits in stimming-ivh5.

`eastvan/blender/export.mjs` writes the Drive view's real data as JSON; `eastvan/blender/build.py` builds, lights and renders it headless. The .blend and the renders stay local in `eastvan/blender/out/`.

- [x] Build the scene from the real alley, city and mountains
- [x] Two low houses in place of the apartment block (fiction)
- [x] First evening picture
- [ ] Tom judges the look
- [ ] What works goes to stimming-ivh5 as the target

## Tom, 2026-12-25

"the houses dont quite look east van and I think we should at this point stop taking OSM buildings literally and just arrange the scene for aestehtics".

- Near houses are now types, not map shapes: Edwardian, Vancouver Special and bungalow, seen from behind, on 33 ft lots. The alley's line and slope stay real.
- `build.py` takes `true` or `composed`. Composed: downtown 1.5 times larger, the far shore 13° further left, the peaks 1.35 times taller.

## Later that day

- Tom: "lets max fidelity suitable for three js -- lets get rid of gaffes etc -- we have an existing east van alley pole in our toys". The pole is the archived toy's (`wires/`), part for part, through `eastvan/blender/pole.mjs`. The toy is not changed.
- Tom: "We are missing OSM height ata from the city in between incl the PoV". True: the page's file keeps only what the eye sees, so 5,371 of 7,538 buildings never reached Blender, and the composed view dropped a whole band. `view.mjs drive --open <file>` now writes them all.
- Heights are still missing for most of the middle city: 90% of buildings from 640 to 1650 m have none in OpenStreetMap. The 30 m height map cannot give them (tested: worse than the default). The city's 2009 roof pieces can; Tom's yes to that download is open.
- Budget now: 1.8 million triangles, 173 draw calls, from 10.3 million.

- Tom: "no we are missing OSM building height DTES strathcone -- stretch between downtown and us". Measured in OpenStreetMap: Strathcona has a height or floor count on 177 of 1,210 buildings, the Downtown Eastside on 547 of 758. The gap is in the map, not in the import. Larger buildings with no height now take one from a known neighbour of like size (`export.mjs`); houses keep a guess. The city's 2009 roof pieces cover the stretch with 2,396 records; not downloaded.

- Tom: "Use the city's heights". The city's 2009 roof pieces now set the heights in Strathcona and the Downtown Eastside. My guesses there were typically 2.0 m off, OpenStreetMap 1.5 m. 26 newer, taller buildings stay as mapped.

- Tom: "Download downtown roofs". 5,226 pieces for downtown. 195 newer, taller buildings and 606 with more parts on the map stay as mapped. All parts of one tower share a colour now. Harbour Centre's disc, Canada Place, BC Place and Science World are still plain blocks.

- Tom: "Build them". Harbour Centre's lookout, the Canada Place sails, BC Place and Science World stand on their real sites. Sites, outlines and most heights come from OpenStreetMap and the city's survey; masts, sail shape and dome panels are judged by eye. Towers have four walls now: condo, office, concrete and old brick; low sheds have a fifth. Parts that start in the air (`min_height`) no longer reach the ground. From the alley only Harbour Centre shows clearly.

- Tom: "Do the foreground", then "the port of vancovuer". Asphalt has stones, cracks, damp rims, tar and a drain; the grass strip is three car pads; petals have five sides and lie on the ground. The port stands on its real rails, silos and yard from OpenStreetMap; crane shapes, their orange, the containers and the ships are by eye. Vanterm stands just outside the frame's right edge.
- Budget: 2.1 million triangles, 233 draw calls. The cut for the engine is still to do.

- The cut for the engine (cut.py). Rays from five eyes, 100° wide and 0.6 m to each side, find every face that shows, casts shade under four suns, or stands in a puddle. The rest goes: 1.90 million triangles become 364k (first written as 352k, a wrong count). With one call for each material and each plant shape it is 137 draw calls; that count is worked out, not measured in an engine. The plan asks for 300k and 150.
- Grass past 8 m has half the blades, each wider. It is the one change that shows side by side; the lawn is a little rougher.
- Checked against the full scene: two moved and turned eyes and a 45° sun. No holes; 1.1% of the pixels or fewer differ by more than 12 of 255.
