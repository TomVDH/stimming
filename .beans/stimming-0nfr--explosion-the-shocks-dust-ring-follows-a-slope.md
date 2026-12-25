---
# stimming-0nfr
title: 'Explosion: the shock''s dust ring follows a slope'
status: completed
type: task
priority: normal
created_at: 2026-12-25T10:44:04Z
updated_at: 2026-12-25T10:46:01Z
---

Tom, 2026-12-25, on the design in docs/plans/volcano-hands.md, which asks for this change: 'Yes, start with rings'.

The dust ring behind a shock front ran on flat ground only. It must run down a slope.

- [x] `SLOPE_GLSL`: `exDustOver()` lays the ring on the host's own ground, `exGround()`
- [x] `SHELL_GLSL`: the clear shell alone, for a pass with no gas
- [x] The Explosion card shows it: Eruption, Shock wave
- [x] WebGL2 only for now: the Eruption has no WebGPU scene yet (`stimming-b15g`)

## Summary of Changes

`SLOPE_GLSL` marches the ring over the host's ground, with long steps in clear air. `SHELL_GLSL` is cut out of `SHOCK_GLSL`. The Eruption now runs a shock front; its Shock wave knob stays at 0, so the card looks the same until you raise it. Seen in stills: Eruption by day at three moments, Nuclear desert unchanged on WebGL2.
