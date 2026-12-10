---
# stimming-xx3m
title: 'FX lab: the inline script of fxlab/index.html splits into panel.js and compare.js'
status: completed
type: task
priority: high
tags:
    - cheap:ui
    - lane:kimi-b
    - score:20
    - strand:fx
created_at: 2026-12-08T05:06:21Z
updated_at: 2026-12-08T06:27:46Z
parent: stimming-gtgt
blocked_by:
    - stimming-7xke
---

Kimi write, mechanical. No visible change.

Wait: another chat has uncommitted fxlab/ work (the Film card, stimming-dagk). Start after it lands; two writers never share fxlab/index.html.

- [x] Brief
- [x] Run
- [x] fxHash unchanged on every card
- [x] Commit

## Summary of Changes

Only the safe parts moved: compare.js (Copies data, 450 lines) and tips.js. fxlab.checkAll() rows and fxHash identical before and after. panel.js was not split: the panel, stack and bench share state (bval, benchId, mode, touch) through one scope, so a split needs a design, not a cut. Left open as a note here.
