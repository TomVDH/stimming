---
# stimming-l0ld
title: 'Car wash: Rinse shows a rain arch and water that sheets down the glass'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:10Z
updated_at: 2026-12-25T07:51:18Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** At the Rinse stop no arch, spray bar or falling water reads. The glass shows beads and a lamp bloom.

**Change:** Make the rinse arch and its water read from the seat.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Yes, broad sheets")
- [x] The change, alone: the rinse curtain has broad sheets that veil the view and take the arch light (`curtain()` in `carwash/src/scene/stations.ts`)
- [x] A look in motion; Tom's verdict: keep the broad sheets (2026-12-25)
- [x] Toy doc updated: no line names the rinse curtain's look

## Finding, 2026-12-25

Tom picked it ("Rinse arch and water"). Looked at 60 fps, 10 stills through the Rinse.

The scene has a rinse water curtain (`curtain()` in `carwash/src/scene/stations.ts`, called in `pass.ts`). It does not read from the seat for three reasons: the top brush hides the arch until the car is almost under it, the curtain is thin bright threads that the lens blur removes, and foam still covers the lower glass.

One trial, taken back, nothing committed: the curtain three times stronger. The stills showed no clear change.

**Change (Tom picks):** a wider change is needed: a spray bar with lit nozzles on the arch, and water that falls as broad sheets, not threads.

Looked at 60 fps, 7 stills: under the Rinse the view behind the glass is a pale green-grey wall of water with soft upright bands, where it was dark. No console errors; tsc clean. The spray bar is not built; it is the second step.

## Spray bar trial, 2026-12-25

Tom: "Keep, add spray bar". The rinse arch already has a spray bar with nozzles at 2.66 m (`arches` in `carwash/src/scene/stations.ts`). Trial: a bright fan of water under each nozzle. Six stills showed no fan: the bar is above the top edge of the glass when the brushes no longer hide it. Taken back, nothing committed.

## Summary of Changes

The rinse water falls as broad sheets that take the arch light. The spray bar's fans are not built, because the bar is out of the picture from the seat.
