---
# stimming-el5l
title: 'Toy bench: Intro knobs open under the header'
status: completed
type: feature
priority: normal
created_at: 2026-12-08T19:19:38Z
updated_at: 2026-12-08T19:29:11Z
---

Plan step 8 (docs/plans/toybench.md): the Intro tab's KNOBS sheet opened over the sticky desk header, covering the tabs. Fix: the sheet sits 12px under the header, full screen keeps its own 12px.

Tom, 2026-12-06 (plan): step 8 is 'Knobs open under the header, not over it'.


Built:
- accesslab/desk.js: a ResizeObserver on the sticky .top sets --top-h to its height (fallback 52px).
- accesslab/panels/intro.js: .is-knobs top is calc(var(--top-h) + 12px); body.is-full keeps top: 12px.

Checked in the pane: header bottom 52, knobs top 64 (12px clear), tabs visible; full screen still places knobs at 12 and Esc exits.


## Summary of Changes
- accesslab/desk.js: --top-h follows the sticky header (ResizeObserver, 52px fallback).
- accesslab/panels/intro.js: knobs 12px under it; full screen keeps 12px. Committed 5511f0fbc.
