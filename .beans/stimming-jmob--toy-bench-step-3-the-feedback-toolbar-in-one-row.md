---
# stimming-jmob
title: 'Toy bench step 3: the Feedback toolbar in one row'
status: completed
type: task
priority: normal
created_at: 2026-12-06T05:48:16Z
updated_at: 2026-12-06T05:55:07Z
parent: stimming-ls6f
---

Plan: docs/plans/toybench.md, step 3. Tom, 2026-12-05: "Yes, step 3". The toolbar has up to 13 controls, mixed / and // separators, and stray // marks; it wraps to two rows at 812 px and four at 375 px.

- [x] Groups: stage (Desktop, Phone, Square) / Split layout / Pin stage, the toy's id; then Overview / Open tab / Preview, then the status
- [x] One separator rule: a / between groups, drawn by CSS; never //
- [x] Collapse all and Light UI move into More
- [x] Narrow screens: the row scrolls sideways under the tab row's edge fade (a kit helper, desk.edges)
- [x] Check at 1280 x 800, 812 x 375, 375 x 812, and in Overview

Checked in the pane: one row everywhere, 45 px at 1280 and 812, 49 px at 375 (was four rows). No fade at 1280; right fade at 812 and 375 on load. Overview: the title, Overview and the status only, no stray slash; Collapse all hides in More. The pane was off screen, so the browser ran no frames: the fade's scroll and resize updates were not seen live (same code as the tab row, seen live in stimming-gm64). Tom's stored desk keys restored (tab, toy); stage ratio and Light UI untouched.
- [x] Tom's look, then commit (Tom, 2026-12-05: "Yes, commit it")

## Summary of Changes

The Feedback toolbar is one row: stage group / Split layout / Pin stage, the toy's id, then Overview / Open tab / Preview and the status. CSS draws one slash between groups. Collapse all and Light UI sit in More. The row scrolls sideways when narrow, under an edge fade. The fade is a kit helper: desk.edges() in desk.js and .edgeFade in desk.css; the tab row uses it too.
