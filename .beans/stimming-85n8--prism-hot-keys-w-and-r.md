---
# stimming-85n8
title: 'Prism: hot keys W and R'
status: completed
type: task
priority: normal
tags:
    - toy:prism
created_at: 2026-12-15T00:32:42Z
updated_at: 2026-12-20T11:16:41Z
---

Tom, 2026-12-14: 'for prism hot keys: w for wave mode toggle; r for clear and reset to init (turns wave mode off too)'.
- [x] W toggles View: Waves on and off (back to the last view, or Lit).
- [x] R clears the table, resets to the first layout, and turns wave mode off.
- [x] Check for a clash with the keys Prism has now (A, G, arrows, Tab, Q, E, + and -); list W and R in How to play only if Tom wants keys shown there (the 2026-12-14 help redo took keyboard rows out for touch and mouse toys).
Files: prism/src/main.ts.

## Summary of Changes
W replaces the View tray shortcut. Verified Lit and Wireframe round trips, repeat suppression and R leaving Waves. Reset also restores prism size.
