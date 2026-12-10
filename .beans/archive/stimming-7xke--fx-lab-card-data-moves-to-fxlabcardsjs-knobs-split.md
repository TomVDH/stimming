---
# stimming-7xke
title: 'FX lab: card data moves to fxlab/cards.js, knobs split into roots and scene'
status: completed
type: task
priority: high
tags:
    - lane:kimi-b
    - score:20
    - strand:fx
    - cheap:ui
created_at: 2026-12-08T05:06:21Z
updated_at: 2026-12-08T06:27:46Z
parent: stimming-gtgt
---

Kimi write, Claude checks fxHash on every card. BENCH leaves bench.js for a pure data module; each knob says root (a module argument) or scene (lab only). No visible change.

Wait: another chat has uncommitted fxlab/ work (the Film card, stimming-dagk). Start after it lands; two writers never share fxlab/index.html.

- [x] Brief (done in this chat, no delegate)
- [x] Run
- [x] fxHash unchanged on 12 cards; BENCH data deep-equal
- [x] Commit

## Summary of Changes

BENCH moved to fxlab/cards.js (pure data, isRoot() marks module roots); bench.js re-exports it. JSON of old and new BENCH is identical; 880 tests pass; fxHash same on 12 cards.
