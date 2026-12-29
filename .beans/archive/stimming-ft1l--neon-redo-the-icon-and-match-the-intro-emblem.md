---
# stimming-ft1l
title: 'Neon: redo the icon and match the intro emblem'
status: completed
type: task
priority: normal
tags:
    - toy:neon
created_at: 2026-11-27T22:47:11Z
updated_at: 2026-12-14T20:07:07Z
---


Create a new Neon icon round, then carry the chosen direction into the menu icon and intro emblem.

- [x] Create a preview of Neon icon directions and matching intro marks
- [x] Review the directions with Tom
- [x] Apply the chosen icon and matching intro emblem
- [x] Verify the menu and intro

Tom's object (2026-11-30): the OPEN sign, framed, one gas per letter. The first preview (`neon/spike-icons.html`) skipped the icon standard; round `icons/spike-neon-1.html` replaces it.

## Summary of Changes

- Round `icons/spike-neon-1.html`: Current, A (the OPEN sign in glass tube) and D (the sign on an isometric lightbox). On the sheet as `neon-1`.
- Tom picked A (2026-11-30). The `#neon` menu tile draws A and strikes its tubes in turn on hover; the letter under the pointer glows.
- `shared/emblems/neon.svg` is the OPEN sign as white tube; the crescent moon goes.
- The off-standard preview `neon/spike-icons.html` is removed.
