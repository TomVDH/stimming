---
# stimming-9kgf
title: 'Sea foam: one Foam detail row for every foam distance'
status: completed
type: feature
created_at: 2026-12-14T05:31:31Z
updated_at: 2026-12-14T05:31:31Z
---

Tom, 2026-12-14: 'lets get them behind an LOD slider -- we're on our way to close out the sea'.

## Summary of Changes

shared/ocean-surface.ts: uFoamLod (default 1, the look unchanged). Foam reads fd = dist / uFoamLod: the lace and net (25 to 220 m), the fine bubble noise and soft edge (300 to 900 m), the crest heads (1.5 to 3.5 km) and the rollers' breaking range. The waves, normals and water keep the true distance.
shared/waterscape.ts: set({ foamLod }). FX lab Ocean card: Foam detail row, 0.25 to 3, default 1, after Lull foam.
Not under it: the pixel-width filter on thin roller strips (it guards against shimmer) and the foam memory's 2.6 m texel. Sea v18.
