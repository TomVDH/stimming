---
# stimming-523v
title: 'FX lab Ocean: Storm Passage''s foam and spray textures'
status: completed
type: task
created_at: 2026-12-13T20:55:35Z
updated_at: 2026-12-13T20:55:35Z
---

Tom, 2026-12-13: 'TAKE THE FUCKING TEXTURES'.

- [x] shared/tex/storm-foam.jpg and storm-spray.jpg, unchanged from heldeneye/storm-passage (MIT)
- [x] stormmaps.ts loads them once; shaders keep their drawn fallback until a map loads
- [x] Fine sea foam: lace, detail and spume from the foam mask as Storm Passage reads it; splash plumes use the spray mask
- [x] Credits, docs; check in Edge; commit

## Summary of Changes

The Ocean card's foam and spray now use Storm Passage's own masks. Size: 663 KB and 424 KB, loaded only by the Ocean card.
