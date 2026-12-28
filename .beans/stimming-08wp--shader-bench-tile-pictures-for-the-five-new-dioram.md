---
# stimming-08wp
title: 'Shader bench: tile pictures for the five new diorama kit cards'
status: completed
type: task
priority: normal
created_at: 2026-12-28T03:35:43Z
updated_at: 2026-12-28T03:38:51Z
parent: stimming-sluc
---

Tom, 2026-12-27: 'Missing pictures'. Fountain, Block water, Far ridge, Lamp shadows and Block screen light have no tile on the home or in the picker.

- [x] Capture the five cards in the pane and write the tiles
- [x] Check the home and the picker
- [x] Tests, commit, push

Open: the systems Smoke, gas and fire and Sea have no card of their own, so they have no picture to take.

## Summary of Changes

Five tiles in shaderbench/tiles (fountain, blockwater, farridge, lampshade, blockscreen), captured in the pane, and index.json now lists 49 of 49 cards. No card on the home or in the picker is without a picture.
Tests: 2 fail, both from other work (docs/query-flags.md, a Transit hub street test).
