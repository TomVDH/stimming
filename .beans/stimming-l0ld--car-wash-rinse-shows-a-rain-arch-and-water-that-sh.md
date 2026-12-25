---
# stimming-l0ld
title: 'Car wash: Rinse shows a rain arch and water that sheets down the glass'
status: todo
type: task
priority: normal
tags:
    - visible
created_at: 2026-12-24T11:43:10Z
updated_at: 2026-12-25T07:47:33Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** At the Rinse stop no arch, spray bar or falling water reads. The glass shows beads and a lamp bloom.

**Change:** Make the rinse arch and its water read from the seat.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [ ] Tom picks it
- [ ] The change, alone
- [ ] A look in motion; Tom's verdict
- [ ] Toy doc updated

## Finding, 2026-12-25

Tom picked it ("Rinse arch and water"). Looked at 60 fps, 10 stills through the Rinse.

The scene has a rinse water curtain (`curtain()` in `carwash/src/scene/stations.ts`, called in `pass.ts`). It does not read from the seat for three reasons: the top brush hides the arch until the car is almost under it, the curtain is thin bright threads that the lens blur removes, and foam still covers the lower glass.

One trial, taken back, nothing committed: the curtain three times stronger. The stills showed no clear change.

**Change (Tom picks):** a wider change is needed: a spray bar with lit nozzles on the arch, and water that falls as broad sheets, not threads.
