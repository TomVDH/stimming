---
# stimming-wykk
title: 'Shader bench: the Wiring tab, on the Sky and weather cards'
status: completed
type: task
priority: normal
created_at: 2026-12-25T02:17:42Z
updated_at: 2026-12-27T06:54:14Z
parent: stimming-sluc
---

Step 6 of the Shader bench plan. A card's Wiring tab shows what its module takes, gives and works with, its files and the code to copy. Every fact comes from the front and the systems.

- [x] shaderbench/wiring.js: the data and the markup
- [x] The tab on the bench page, only on cards whose front says its wiring
- [x] Combined card fronts name their member fronts (of)
- [x] Test (tests/shaderbench-wiring.test.mjs)
- [x] Tom looks (2026-12-24: his next word was "Wire the 26 cards")

## Summary of Changes

The Wiring tab shows on every card with a front: Takes, Gives, Works with, In systems, Files and the code lines. It reads the fronts and the systems; it holds no written prose. Wiring on the other fronts: stimming-rh6w.
