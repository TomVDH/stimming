---
# stimming-gxhn
title: 'Shader bench: rebuild the desert and eruption shots in a spike'
status: completed
type: spike
priority: normal
created_at: 2026-12-28T04:02:45Z
updated_at: 2026-12-28T04:45:24Z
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

## Desert crown

- [x] Darken smoke slightly and ease late undulations. Trace the wind.
- [x] Expose editable values and check persistence, replay and both shots.

### Desert crown result

Smoke albedo drops from 0.72 to 0.64. From Cap to Crown, the wind aloft rises from 12 to 20 m/s. Turbulence, vorticity confinement and latent heat ease down. Billow lifetime doubles. The shared modules stay intact.

Smoke opens six controls. The browser stores overrides. Motion edits rebuild to the current frame after Cap. Reset restores the shot and Copy JSON exports the settings. An even picture width avoids a centre seam when the panel opens.

Checked Cap, Crown, 38 s, replay, pause, tab hiding, reload, reset, the eruption switch and all three pane sizes. All 58 focused tests pass.

NEXT: Tom reviews the late motion in the desert spike.
