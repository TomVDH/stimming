---
# stimming-krlj
title: 'Leaky condo: the tarp passes through the scaffold'
status: completed
type: bug
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-12-06T23:09:44Z
updated_at: 2026-12-14T20:08:19Z
parent: stimming-w7to
---


Tom, 2026-12-06: "the tarp clips on the scaffolding sometimes -- the building looks good".

Two causes, both in Leaky condo's own files:
1. sim.js stops only the points flagged on a tube line. When the sheet slides in x or y, an unflagged point crosses a ledger or a standard and sinks to -0.3, so the tube shows in front of the sheet.
2. main.js runs each transom to z 0.12, past the face. Its end pokes 0.09 m through the sheet at every tie.

## Checklist

- [x] sim.js: the floor under the sheet follows the distance to the nearest tube, not a per-point flag (test: the sheet never passes behind a tube, through 24 hard gusts)
- [x] main.js: the transoms stop behind the sheet
- [x] Check in the pane: console clean; npm run check passes
- [x] Tom judges live (2026-12-06: "Looks good")
- [x] Docs; commit and push

## Summary of Changes

- `tarpwrap/sim.js`: `floorAt(x, y)` replaces the per-point tube flag. Within 0.36 m of a standard or ledger the sheet stays at z 0 or more; it eases to the wall depth (-0.3) by 0.9 m.
- `tarpwrap/main.js`: transoms stop at z 0, behind the sheet.
- `tests/tarpwrap.test.mjs`: the sheet never passes behind a tube through 24 hard gusts.
- `docs/toys/tarpwrap.md`: the Sheet line.
