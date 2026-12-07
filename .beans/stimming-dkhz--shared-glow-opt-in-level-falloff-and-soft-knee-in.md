---
# stimming-dkhz
title: 'Shared glow: opt-in level falloff and soft knee in bloomChain'
status: completed
type: task
priority: high
created_at: 2026-12-06T19:53:15Z
updated_at: 2026-12-07T06:48:30Z
parent: stimming-3s8z
---

Star Chart's graphics pass (stimming-sl8z, G1 and G3) asks for two opt-in bloomChain options. Tom, 2026-12-06, relayed by that chat: "the glow is fierce and the bloom etc is a little too unrefined"; "talk to the shared fx chat and get a series of subsessions underway to get this implemented".

- [x] falloff (0 to 1): tight levels strong, wide levels faint; total weight stays the level count
- [x] knee (0 to 1, a share of the threshold): soft knee; 0 is today's hard knee
- [x] Defaults give today's frame bit for bit (old chain against new in the pane)
- [x] FX lab Glow card gets Falloff and Knee knobs
- [x] Commit (898ca8c3); Star Chart takes both (render.js: falloff 0.4, knee with KNEE_LIFT)
- [x] Tom's look, live (Tom, 2026-12-06: 'Looks good')

## Proof

In the pane: the live site chain (tomvdh.github.io) and the new chain ran one random RGBA16F frame. Defaults, threshold 0.9 with 4 levels, and threshold 0.5 with 3 levels and cap 2: max diff 0. Falloff 0.5 and 1 keep the total light (ratio 1.0004, 1.0009). A knee lets in light under the threshold, so the total rises: a toy may raise its threshold with it.

## Summary of Changes

bloomChain takes two opt-in options: falloff (tight levels strong, wide levels faint, same total light) and knee (a soft knee as a share of the threshold). The defaults give the old frame bit for bit. The FX lab Glow card has Falloff and Knee knobs. Star Chart uses both. Tom approved the look.
