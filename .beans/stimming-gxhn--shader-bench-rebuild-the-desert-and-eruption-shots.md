---
# stimming-gxhn
title: 'Shader bench: rebuild the desert and eruption shots in a spike'
status: completed
type: spike
priority: normal
created_at: 2026-12-28T04:02:45Z
updated_at: 2026-12-28T04:24:54Z
parent: stimming-sluc
---

Can two new sequences on the shared WebGPU gas give each shot its own motion and scale? Tom requested a complete redo as a spike. Keep both originals.

- [x] Desert: new shot and motion.
- [x] Eruption: new shot and motion.
- [x] Check both in the pane and test playback.

## Summary of Changes

Both sequences run on the shared WebGPU Explosion and Surge modules. The desert has a short flash, ground shock, rising stem and rolling cap. Six volcanic bursts throw hot fragments while ash travels down the cone. The original card stays intact.

Open /shaderbench/spikes/spike-explosion.html?kind=desert&at=26 or ?kind=eruption&at=11. Replay starts at zero. A backward jump rebuilds the gas. WebGPU only.

Checked both shots, controls, reduced motion and simulated tab hiding in the pane. Checked layouts at 1280 × 800, 375 × 812 and 812 × 375. The focused tests pass.

NEXT: Tom reviews the isolated spike before any change to the card or shared modules.

## Smoke quality

Tom likes the shapes, but the smoke shows moiré. Keep both sequences.

- [x] Compare the same frames with Billows sampling and detail changes.
- [x] Check playback and both shots.

### Smoke result

Both shots take Detail and Fine detail from the Billows front. March steps rise from 88 to 144 (High: 116 to 192). No changes to the gas, light, motion or shared modules.

In the same 1132 × 832 canvas, mean absolute green difference from the four adjacent pixels in the cap fell from 3.20 to 1.20 at 26 s in Desert and 6.46 to 2.30 at 21 s in Eruption. Using neighbours 18 pixels away, contrast stayed within 4%. This measures fine variation in two stills, not motion. Playback ran in real time in the pane. The 46 focused tests pass.

NEXT: Tom checks both plumes in motion.
