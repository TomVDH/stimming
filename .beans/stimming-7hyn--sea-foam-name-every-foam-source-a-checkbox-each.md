---
# stimming-7hyn
title: 'Sea foam: name every foam source, a checkbox each'
status: completed
type: feature
created_at: 2026-12-14T05:41:34Z
updated_at: 2026-12-14T05:41:34Z
---

Tom, 2026-12-14: 'PLEASE ASSESS ALL FOAM GENERATING PARTS OF THIS SHADER AND NAME AND DETERMINE THEM --- GIVE ME CHECKBOXES SO I CAN DISABLE THEM MYSELF SO I CAN ISOLATE THE EFFECT'.

## Summary of Changes

The surface's foam parts, in shader order (FOAM_PARTS in shared/waterscape.ts):
1. Roller caps: spill x on the rollers' crests, held to the FFT peaks (Crest foam).
2. Fold wash: the soft pattern where the FFT folds (Lull foam with fine shading).
3. Old foam: the FFT foam memory, 512 px over 1320 m (Lull foam).
4. Field foam: the Field model's laid foam (Lull foam).
5. Spume: code-red streaks (Lull foam).
6. Head caps, 7. Head froth, 8. Head old foam: the three parts of Storm Passage's crest heads (Crest foam).
9. Lace holes: the net that takes foam away near the eye.
10. Milky veil: the tint under the surface round foam.
Not on the list: the Fluid model's foam (its own model), the rogue wave's foam (no rogue on the card) and the spray plumes (Spindrift row).
Shader: uFoamOnA, uFoamOnB (vec4) and uFoamOnC (vec2), default 1. set({ foamOn }). FX lab: a 'checks' list on a card draws those rows as checkboxes; the Ocean card has a Foam parts group of ten. Checked: ten boxes; all sources off leaves clear water. Sea v21.
