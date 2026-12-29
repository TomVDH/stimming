---
# stimming-urrj
title: 'Gas giant dive: heat and pressure through the Furnace breach'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T05:31:12Z
updated_at: 2026-12-22T05:51:16Z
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

## Tom’s review

Tom: “still feels tepid and weird to be fair.” The implementation is committed as 6e4f9c9e9. The ending is not signed off. See stimming-xznd for the Claude handoff.

## Sound references for audition

Tom wants suggestions for real recordings rather than synthesis. These links are candidates only. No new audio was added.

- [Car underside cooling metal clicks, zimbot](https://freesound.org/people/zimbot/sounds/203069/) (CC BY 4.0). Sparse local ticks while the glass heats faster than the liner.
- [Metal Stress Frictions, FTUS](https://motionarray.com/sound-effects/metal-stress-frictions-1866377/) (commercial). A pier flexing under wave load. Short groan before the 770 bar buckle, then a hard slip on the right at 870 bar.
- [Ice Crystal Fractures, Audio Planet](https://motionarray.com/sound-effects/ice-crystal-fractures-135640/) (commercial). Thin ice over an air pocket. Follow the fracture from right to left over one inward steel thump.

Proposed mix: pull the outside rumble down after the existing instrument short. Leave one close tick, then a quarter-second of quiet before failure. Cut the cabin reflections when the rim clears the eye. The full cue sheet is in docs/plans/gasgiant.md.
