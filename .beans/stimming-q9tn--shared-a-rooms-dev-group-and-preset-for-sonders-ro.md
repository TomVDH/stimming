---
# stimming-q9tn
title: 'Shared: a rooms Dev group and preset for Sonder''s rooms'
status: completed
type: task
tags:
    - toy:depanneur
created_at: 2026-12-20T09:51:23Z
updated_at: 2026-12-20T09:51:23Z
parent: stimming-sayr
---

Tom, 2026-12-20: "Add the group" (the flats' session asked for a rooms group in shared/devrows.js and shared/fx-presets.js).

The dépanneur is the second toy that uses Sonder's rooms (shared/megacity/near/rooms.js). The rule: every shared module shows its values in the toy's Dev sheet, one group per module.

- [x] DEV_ROWS.rooms: the keys of GLASS, with GLASS's defaults
- [x] FX_PRESETS.depanneur.rooms
- [x] A test holds the defaults equal to GLASS

Sonder keeps its own rows (pane.*). No room shader file changes.

## Summary of Changes

- `DEV_ROWS.rooms`: 13 rows, with Sonder's labels and ranges. Sonder keeps its own rows.
- `FX_PRESETS.depanneur.rooms`: window light 0.8, no mirrored windows.
- `tests/depanneur-flat.test.mjs` compares the defaults with `GLASS`.
