---
# stimming-woes
title: 'Star Chart: bake the pulsar''s striped wind'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T02:44:15Z
updated_at: 2026-12-14T20:12:44Z
---


Tom, 2026-12-06: "pulsar fps is low -- can be baked?" The pulsar ran at about 2 fps at full view. The striped wind marched 24 steps of trig on every pixel.

- [x] Bake the sheet in the spin frame into a 128³ R16F cube (WBAKE)
- [x] Keep the outward grain live from the shared noise texture
- [x] Dev row Bake, Striped wind, for an A/B
- [x] Doc row and Bakes note

## Summary of Changes

The sheet reads from a spin-frame bake; one texture read replaces asin, atan, tan, cos and pow per step. Numeric check: same mean as live, mean error 0.004. Tom judged it live and approved the commit.
