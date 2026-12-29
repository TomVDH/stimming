---
# stimming-1enf
title: 'Sonder: audit the whole furniture library against the hybrid converter'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-28T04:13:41Z
updated_at: 2026-12-28T04:20:06Z
parent: stimming-msj1
---

Follow up on the contact sheet comparison across the library. No visual or production changes.

- [x] Inventory actual geometry, material and variant paths by family.
- [x] Run a repeatable audit against the converter and real tower layouts.
- [x] Document coverage and gaps, then run the Sonder checks.

## Summary of Changes

Added tools/sonder-furniture.mjs, a library regression test and the command in docs/toys/sonder.md. No rendering changes. The tool builds the actual detailed meshes and checks indexed positions and normals, contact bounds and material IDs, plus the set of profile paints. This does not establish an image match or count every repeated prop in a mixed set. Street rows are isolated inputs only.

333 definitions: 167 room, 28 window, 138 street. All 86 fixtures built. The 979 parts in room sets comprise 701 plain boxes, 84 rounded boxes, 135 profiles with a seeded variant, 22 with an explicit variant, 11 plant inputs, 22 spheres and four mirrors. Another 46 seeded profiles and 30 boxes stand in window sets.

Both detail levels checked across all 923 rooms for seeds 7 and 980301. Seed 7 first in each pair. Counts are exposure to a path, not confirmed image differences.

- spike-surface.js uses kind zero for profiles without a fixed variant. The original rmTurned chooses one of four by seed. 31 profile families in room and sill definitions. Excluding sills: 5834/5805 placements in 883/882 rooms. Prop paint uses a short palette and a fixed gloss.
- The hybrid uses the first of two arrangements for 779/741 sills and skips 141/150 recessed ones. The coarse contact table lacks 1017/839 boxes present only at close range. The glass test also culls 214/212 layout parts. Check face coordinates before changing this.
- rmPlace adds 0.4 for mirrored kitchen and furniture finishes. The hybrid keeps the original integer. Mirrored kitchens occur in 70/70 rooms, mirrored furniture in 578/595. Only some finishes read the flag.
- Plants use generic leaves, mirrors use boxes, balls share one tint. Seed 7: 173, 131 and 26 rooms respectively. 699 rooms use one of the 67 profile fixtures. The other 224 use simpler bulb or strip shapes. Rare animated finishes also differ.

108 Node tests passed, zero failed, eight existing TODOs. Syntax, menu parse and whitespace passed. Existing non-indexed geometry warning during tower construction.

NEXT: match variant choice across all 31 families in the experimental converter. Verify against the GPU seed before assuming CPU sine gives the same result. Tom reviews visuals.
