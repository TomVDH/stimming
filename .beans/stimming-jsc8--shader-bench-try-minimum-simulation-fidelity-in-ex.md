---
# stimming-jsc8
title: 'Shader bench: try minimum simulation fidelity in Explosion playback'
status: completed
type: task
priority: normal
created_at: 2026-12-28T07:04:19Z
updated_at: 2026-12-28T07:11:17Z
parent: stimming-sluc
---

Try a small gas grid and adaptive playback in the isolated spike. Keep the original shots for comparison.

- [x] Add a minimum setting and restore full drawing resolution on pause.
- [x] Measure Launch pad and inspect the plume.
- [x] Check seeking, settings and original shots.

## Summary of Changes

Add &min to Launch pad or Oil tank for the trial. The 48 x 60 x 48 gas runs at 30 Hz. Playback adapts the pixel count. Pause draws at full resolution with 240 march steps and keeps the small gas grid. Original links retain their settings.

Launch pad: 156 frames in 5.21 seconds through breakup. Oil tank: 91 in 3 seconds. Fine wires can break up during playback. Checked rewind, settings, reset, resume, end, hidden tab, three canvas sizes and the original shots. 66 focused tests pass.

NEXT: Tom compares the minimum and original shots.
