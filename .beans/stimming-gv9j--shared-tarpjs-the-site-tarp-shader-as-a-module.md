---
# stimming-gv9j
title: 'Shared: tarp.js, the site tarp shader as a module'
status: todo
type: task
priority: normal
created_at: 2026-11-30T08:54:51Z
updated_at: 2026-12-06T07:23:56Z
parent: stimming-3s8z
---

Tom, 2026-11-30: 'close out with a new module for that tarp shader'. That is his yes for the shared change.

- [x] shared/tarp.js: TARP_WIND (tpWind, tpBelly) and TARP (tpTubes, tpLift, tpGrime, tpThick, tpLamp, tpOutside, TP_TINT).
- [x] Tarp wrap is the reference: hero sheet, neighbour block and huge facade call it.
- [x] Row in shared/AGENTS.md; toy doc.
- [ ] Dev rows group in shared/devrows.js and an fxlab card: not asked, not done.

Notes: the hero and neighbour shaders are a move of the same lines. The facade's slowest wind wave now runs at 0.525 rad/s, was 0.52. Checked as a still in the pane: it compiles and draws; not compared pixel for pixel (the page is not deterministic), not judged in motion, not on Windows.

Parked 2026-12-06, docs/plans/equalize.md
