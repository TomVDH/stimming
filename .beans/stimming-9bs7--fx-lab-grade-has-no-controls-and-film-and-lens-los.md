---
# stimming-9bs7
title: 'FX lab: Grade has no controls, and Film and Lens lose their choice names'
status: completed
type: bug
priority: high
created_at: 2026-12-23T10:59:02Z
updated_at: 2026-12-23T11:09:05Z
---

`fromFront()` in `fxlab/cards.js` writes `names`. Grade, Film and Lens write their own `names` before it, so the front's list wins.
Grade's pinned Scope pick then has no names, and the panel stops with a TypeError. Seen in the pane, 2026-12-23. The cause is stimming-7pvj.

- [x] A test that fails on the fault
- [x] The three cards keep their own names
- [x] A look at the three cards in the pane
- [x] Merged (PR 241)

## Summary of Changes

Grade, Film and Lens write their choice names after `fromFront()`, so the front no longer wins. A test in `tests/fx-standard.test.mjs` holds the order.
