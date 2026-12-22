---
# stimming-urrj
title: 'Gas giant dive: heat and pressure through the Furnace breach'
status: completed
type: task
priority: normal
created_at: 2026-12-22T05:31:12Z
updated_at: 2026-12-22T05:38:57Z
parent: stimming-xznd
---

Tom wants the deepest descent and ending to feel more spectacular and immersive, with heat, temperature, graphics and suggestions for recorded sound instead of synthesis.

- [x] Tie visible heat and pressure to the existing glass and hull
- [x] Carry the descent through the breach into the whiteout
- [x] Check the sequence on both renderers and reduced motion
- [x] Document the ending and suggest recordings and cues

## Summary of Changes

The glass and liner warm separately. Heat travels into the laminate, the rail buckles at two pressures and the loaded cheek breaks into long slivers. The eye passes the rim and falls into a rising hot front. The brightest gas fills the exposure first. The sequence lasts 4.8 s at default. Added three recording references and cues in docs/plans/gasgiant.md for Tom to audition.

Checked WebGL2, WebGPU, 375 × 812, 812 × 375, 1280 × 750, simulated reduced motion and the orbit reset. Build, GPU compilation, Gas Giant type check, SVG and all 14 Gas Giant tests passed. Root type check still fails in unrelated shared JavaScript.

NEXT: Tom reviews /gasgiant/?dev&alt=-575 and the sound references.
