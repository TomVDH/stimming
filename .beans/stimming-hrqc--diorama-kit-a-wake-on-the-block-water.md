---
# stimming-hrqc
title: 'Diorama kit: a wake on the block water'
status: completed
type: task
priority: normal
created_at: 2026-12-28T03:40:58Z
updated_at: 2026-12-28T09:30:38Z
parent: stimming-yjbi
---

Tom, 2026-12-27: "Add the ferry's wake".

No shared module has a wake for a small block. It becomes a part of Block water (`shared/diorama/water.ts`), so any boat in a diorama can leave one.

- [x] Tell the Shader bench session and the owner of `shared/diorama/` before the first shader edit
- [x] A boat gives its place, its heading and its speed; the water keeps the trail
- [x] White water behind the propellers that spreads and fades, the V of waves, and the wash along the hulls
- [x] It bends with the way of the boat, dies out when the boat stops, and costs nothing when no boat moves
- [x] Knobs in the front, on the card and in the Dev sheet
- [x] The ferry uses it, in and out, and when it backs away from the dock
- [x] Reduced motion: no wake
- [x] Tests, docs, frame time
- [x] Tom looks

## Summary of Changes

The ferry leaves a wake. Tom: 'Good, build the street'.
