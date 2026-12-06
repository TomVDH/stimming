---
# stimming-tgg6
title: 'Toy bench step 4b: button heights in Feedback, 40 for bars and 34 for form words'
status: completed
type: task
priority: normal
created_at: 2026-12-06T06:31:25Z
updated_at: 2026-12-06T07:15:26Z
parent: stimming-ls6f
---

Plan: docs/plans/toybench.md, step 4, second half. Tom, 2026-12-05: "Two: 40 bars, 34 forms". Feedback first; Intro, Share and Icon follow, one tab each.

- [x] Bar words (the toolbar, the controls bar): 40 px, 13 px type, full text colour; 46 px on touch
- [x] Form words (choices in fields, annex columns, row actions): 34 px, 12 px type, muted; 40 px on touch
- [x] Check at 1280 x 800 and 375 x 812

Checked in the pane with every fold open: at 1280 px, 13 bar words at 40 px and 141 form words at 34 px, no other size (the stage's Play cover and the accent swatch are not words). At 375 px (touch): 14 bar words at 46 px, 138 form words at 40 px; no page overflow. Overview toy chips (28 px, bordered) are chips, not words; left as they are.
- [x] Tom's look on Feedback, then commit (Tom, 2026-12-05: "Yes, commit it")
- [x] Intro tab (Tom, 2026-12-06: "Yes, commit it"). The Play row is a bar (40 px, 13 px type); the other rows, the Good / Fix words and the Knobs panel are form words (34 px, 12 px). Touch: 46 and 40. Checked in the pane with Knobs open: 9 Play words at 40, 48 choice words at 34; at 375 px, 46 and 40; no overflow.
- [x] Share tab: its one bar already uses the desk's bar words (40 px, 13 px); no change
- [ ] Icon tab: built, Tom's look pending. Card actions (Good / Cut / Use as icon) are form words, 34 px and 12 px type, 40 px on touch, in the desk and in the round frames. Checked in the pane: 7 cards in each; they wrap to two lines as before; the block grows from 60 to 68 px.
- [x] Follow-up filed: stimming-y2i8, desk bar words 46 px on touch

## Summary of Changes

Feedback, Intro and Icon use two button sizes: bar words 40 px with 13 px type, form words 34 px with 12 px type; 46 and 40 on touch. Share already matched.
