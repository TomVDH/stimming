---
# stimming-mz2d
title: 'TV tree: perf pass'
status: in-progress
type: task
priority: normal
tags:
    - toy:tvtree
created_at: 2026-12-07T03:52:09Z
updated_at: 2026-12-14T20:10:58Z
---


Tom, 2026-12-06: 'tv tree has performance issues' then 'Performance first'. Follows stimming-47vn.

Rules: one perf change at a time. Do not change the look unless Tom says. Measure GPU time per part with ?qa (window.__qa.gpu). Tom judges each change live, in motion.

Suspects from the audit: post (4x MSAA half-float target plus bloom at up to 1.4 Mpx), the loop never rests while a set is lit, the atlas draws off sets too, the PBR set materials (clearcoat, sheen, grain), more geometry from the random kinds, the sudden pixel-ratio drop.

## Checklist
- [x] ?qa hook: GPU time of the frame and its parts, plus switches for the split
- [x] Profile: record the cost split in this bean
- [ ] One change at a time; ms before and after in this bean
- [ ] Tom checks each change live

## Profile (2026-12-06, hidden pane, 1.03 Mpx)

The GPU is shared with other tabs, so medians swing 10 to 24 ms. Minimums are steadier.

| Run (frame, 40 timed) | Median ms | Min ms |
|---|---|---|
| As main | 11.5 to 13.9 | 4.8 to 6.8 |
| Bloom off | 3.5 | 1.9 |
| MSAA off | 5.5 | 1.5 |
| Plain set materials (no PBR) | 13.2 | 6.2 |
| One resolve before bloom (copy pass) | 11.2 to 19.1 | 2.7 to 4.0 |

- Parts: atlas 1.8 ms, scene alone 4.6 ms, post 9.8 ms (medians).
- CPU: step 0.3 ms, draw call 2.8 ms.
- Scene: 98 draws, 244k triangles (tree, shrubs, ground: 173k; sets: 65k).
- PBR costs below the noise.
- GPU and CPU leave room for 60 fps. The likely cause is frame pacing: a calm tree steps at 24 fps (20 fps on a 60 Hz screen). Swinging sets ran at that pace too.

## Change 1: full rate while a set moves (2026-12-06)

- loop.ts: `lively = act || motion`. A set in motion runs at full rate until it settles. Programmes alone keep the calm pace.
- Awaits Tom's live check.

## Change 2: calmer springs (committed)

Tom: 'stills feels ery elasticy -- smoother pls'. Damping is raised; stiffness stays.

| Spring | Damping before | After |
|---|---|---|
| Trunk sway | 1.0 | 3.5 |
| Branch wobble | 2.2 | 7 |
| Hanging-set air drag | 0.42 | 0.9 |
| Seated slide | 5 | 9 |
| Seated tilt | 3.2 | 6 |
| Twist | 0.9 | 3 |
| Rabbit ears | 2.6 | 5 |
| Bump restitution | 1.35 | 1.1 |
