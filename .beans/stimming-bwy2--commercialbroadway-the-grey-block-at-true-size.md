---
# stimming-bwy2
title: 'Commercial–Broadway: the grey block at true size'
status: in-progress
type: task
created_at: 2026-12-25T19:10:39Z
updated_at: 2026-12-25T19:10:39Z
parent: stimming-w4ls
---

Stage 2 of stimming-w4ls. Tom, 2026-12-25: "Yes, build it grey".

- [x] The place from the map data, turned so that the trench runs along x: `broadway/bake/map.py` writes `src/map.ts`
- [x] The block is 236 by 208 m, not 170 by 170: both street bridges and the whole upper platform fit
- [x] Soil, trench, streets, both bridges, 18 buildings
- [x] Guideway with columns, tracks, both stations, trains as plain boxes, 110 people who stand
- [x] The strip behind the trench sinks when it faces the camera
- [x] Kit: turned boxes in the distance field, parts of any shape, a middle for the far view, a loop that rests. Transit hub gives the same pictures
- [x] Test: `tests/broadway.test.mjs`
- [ ] Tom's look. His first words: "holy fuck how did you get it so close to the real thing"

The kit needed no wall at an angle: the map is turned instead, so the trench is square to the axes and the streets are not.
