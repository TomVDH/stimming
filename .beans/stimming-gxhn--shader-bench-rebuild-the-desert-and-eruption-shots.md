---
# stimming-gxhn
title: 'Shader bench: rebuild the desert and eruption shots in a spike'
status: completed
type: spike
priority: normal
created_at: 2026-12-28T04:02:45Z
updated_at: 2026-12-28T04:17:44Z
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
