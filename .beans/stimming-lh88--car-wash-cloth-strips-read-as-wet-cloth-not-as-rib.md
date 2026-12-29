---
# stimming-lh88
title: 'Car wash: cloth strips read as wet cloth, not as ribbed tubes'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:10Z
updated_at: 2026-12-25T07:43:45Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** At the Mitters stop the hanging cloth shows as brown columns with even ribs, like corrugated card.

**Change:** Change the cloth surface: felt nap, wet sheen, uneven edges, no even ribs.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

Tom, 2026-12-13 (first-wave answer 3): models and PBR on brushes and gantry.

- [x] Tom picks it (2026-12-25: "Yes, whip them")
- [x] The change, alone: the drum strips whip sideways as the drum turns, more toward the tips (`cloth()` in `carwash/src/scene/stations.ts`)
- [x] A look in motion; Tom's verdict: keep (2026-12-25)
- [x] Toy doc updated: no line names the strips' ribs

## Finding, 2026-12-25

The brown ribbed wall is not the mitter curtain (its felt is dark blue). It is the brush drums' cloth (`cloth()` in `carwash/src/scene/stations.ts`): strips 6 cm wide in four shells, out of focus behind the glass. The strips stand still along the drum's axis, so the ribs stand still while the drum turns.

Two trials, each taken back, nothing committed:
1. Mitter strips with own widths, worn edges and a nap: no change in the picture.
2. Drum strips with unequal widths, flat faces and own tones: the ribs stay even, because four shells and the lens blur average them.

**Change (Tom picks):** the strips whip sideways as the drum turns, so no rib stands still.

Looked at 60 fps through a wiped fan, three stills: the ribs are wavy lines that change between stills. No console errors; tsc clean.

## Summary of Changes

The brush drums' strips whip sideways as the drum turns, so the ribs do not stand still. The mitter cloth is unchanged.
