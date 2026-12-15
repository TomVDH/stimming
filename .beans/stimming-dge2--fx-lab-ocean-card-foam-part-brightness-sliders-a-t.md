---
# stimming-dge2
title: 'FX lab Ocean card: foam part brightness sliders, a top-down view'
status: completed
type: task
created_at: 2026-12-14T08:50:06Z
updated_at: 2026-12-14T08:50:06Z
---

Tom, 2026-12-14: 'can we get a top down type of representation ... we also want intensity sliders for ALL foam types brightness'.

## Summary of Changes

- fxlab/cards.js: the ten foam part rows are sliders, 0 to 2 in steps of 0.05 (Lace holes 0 to 1); 0 is off. The shader already multiplies by them. A Top down check in View.
- fxlab/oceanbench.js: Top down hangs the eye straight over the target, north up; Distance sets the height.
Checked in the pane: sliders show, the top-down view draws, no console errors. Sea v27.
