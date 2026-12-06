---
# stimming-gm64
title: 'Toy bench step 2a: the tab row shows it scrolls on narrow screens'
status: completed
type: task
priority: normal
created_at: 2026-12-06T05:36:33Z
updated_at: 2026-12-06T05:37:36Z
parent: stimming-ls6f
---

Plan: docs/plans/toybench.md, step 2, first half. Tom, 2026-12-05: "Yes, step 2". At 375 px the tab row hides YAML with no cue.

- [x] desk.css: the tab row fades at an edge that has more tabs past it (960 px and less)
- [x] desk.js: toggle the edge classes on draw, scroll and resize
- [x] Check at 375 x 812, 812 x 375 and 1280 x 800

Checked in the pane: at 375 px the row fades right at the start, both sides mid-scroll, left at the end; YAML shows when scrolled. At 812 and 1280 px all tabs fit; no fade. No console errors.
- [x] Tom's look, then commit (Tom, 2026-12-05: "Yes, commit it")

## Summary of Changes

At 960 px and less the tab row fades at each edge that has more tabs past it. desk.js toggles more-l and more-r on draw, scroll and resize; desk.css draws the fade with a mask, 32 px (--s-6).
