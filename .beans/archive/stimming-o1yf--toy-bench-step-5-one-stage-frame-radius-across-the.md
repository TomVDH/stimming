---
# stimming-o1yf
title: 'Toy bench step 5: one stage frame radius across the desk tabs'
status: completed
type: task
priority: normal
created_at: 2026-12-06T07:16:10Z
updated_at: 2026-12-06T07:24:27Z
parent: stimming-ls6f
---

Plan: docs/plans/toybench.md, step 5. Tom, 2026-12-06: "Yes, step 5". Feedback, its live bar and Intro stages are 18 px; Share's card frame is 10 px.

- [x] Stages read --r-stage (18 px); Share's frame moves from 10 to 18 px
- [x] Icon cells and Feedback icon tiles read --r-cell (14 px, no change)
- [x] Size rules stay per tab; the plan says so
- [x] Check the Share tab at 1280 x 800 and 375 x 812

Checked in the pane: Share frame 18 px at 1200 and 343 px wide; Feedback stage and Intro stage 18 px; Feedback icon tile 14 px; no page overflow at 375 px. Tom's stored tab and toy restored.
- [x] Tom's look, then commit

## Summary of Changes

- Stage frames read `var(--r-stage)` (18 px): Feedback frameBox and barLive, Intro stage, Share frame.
- Share's card frame went from 10 px to 18 px; the only visible change.
- Icon cells and Feedback tiles read `var(--r-cell)` (14 px, same look).
- Stage sizes stay per tab; the plan says why.
- Tom's yes, 2026-12-06.
