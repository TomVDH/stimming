---
# stimming-76x5
title: 'Shared Baked light: tighter packs, with no loss'
status: completed
type: task
priority: normal
created_at: 2026-12-28T21:28:39Z
updated_at: 2026-12-28T21:31:17Z
parent: stimming-c7n3
---

Tom, 2026-12-28: "Pack them tighter". The reader is in shared/bakedlight-fx.ts, the writer in tools/bakedlight/kit.py. Bytes of one kind lie together, each as the difference from the one before.

- [x] Reader, writer and test
- [x] The five packs in the new form, each value the same
- [x] The card and Dépanneur draw as before

## Summary of Changes

Form 2 of the pack. stair, shop, street, cars and corner: 4,474,630 bytes became 2,488,211. A script read both forms and compared each index, place, normal, light and surface: all the same. A new bake of the card's corner with the new writer gives the same values too. Dépanneur is 5.9 MB, from 7.7 MB. A page with the old reader and a new pack, for some minutes after a publish, shows today's parts.
