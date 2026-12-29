---
# stimming-7fyu
title: 'Star Chart: UHZ1''s glow and oval brighter; the Sun''s corona and haze drawn pale'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T07:42:41Z
updated_at: 2026-12-14T20:09:08Z
parent: stimming-e35i
---


Audit pair 17 (stimming-4vft low rows).

- [x] UHZ1: the violet cluster glow 0.32 (was 0.18); the oval 0.02 D at 1.1 (was 0.012 D at 0.7)
- [x] Sun: a pearl share (0.7) of haze and corona light drawn pale, not on the brown ramp
- [x] Stills; Tom judges live
- [x] Doc lines

## Summary of Changes

render.js: lensScene lifts UHZ1's glow and oval. The volume pass splits haze and corona light by `uPearl` into its free blue channel; `sig` returns it as a third part, and `grade(vec3)` draws it at the ramp's brightness as a pale warm grey. `grade(vec2)` stays for every other caller. sun.js: the Sun takes `pearl: 0.7`; every other star keeps 0. Tom: 'Build the corona tint', then 'Good, commit pair 17'.
