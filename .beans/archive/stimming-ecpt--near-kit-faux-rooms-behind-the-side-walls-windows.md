---
# stimming-ecpt
title: 'Near kit: faux rooms behind the side wall''s windows'
status: completed
type: task
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-12-06T23:13:48Z
updated_at: 2026-12-14T20:13:36Z
parent: stimming-w7to
---


Tom, 2026-12-06: "would be good to have some flickering or faux inside 3d shading on the windows (like how cities skylines 2 and spiderman on ps5 did it)". Which windows: "Side wall (Recommended)".

A change in shared/megacity/near/wall.js: its own bean, Tom's yes before the edit.

## Checklist

- [x] Tom approves the design (2026-12-06: "Approve it"; docs/plans/window-rooms.md)
- [x] wall.js: interior mapping on the side wall's glass; TV flicker in the screen rooms
- [x] Leaky condo and City lab drive the flicker clock
- [x] Check in the pane: console clean, idle sleeps, reduced motion steady
- [x] Tom judges live (2026-12-06: "Looks good")
- [x] Docs; commit and push

## Summary of Changes

- `shared/megacity/near/wall.js`: interior mapping on the glass (`roomPatch`, `ROOM_FS`). A room box 3.2 to 4.8 m deep behind each window; lit rooms with a lamp, a pendant shade, a furniture card and a blind or curtains; dark rooms; screen rooms with TV flicker on `opts.clock`. One shader source for every wall (fixed slots: 8 columns, 16 floors).
- `shared/megacity/near/block.js`: one `uT` for the tarp and both walls.
- `tarpwrap/main.js`: `wallClock`, set in `render()`.
- `citylab/index.html`: the Side wall drives its clock unless motion is reduced.
- Docs: `docs/plans/window-rooms.md`, `shared/AGENTS.md`, `citylab/AGENTS.md`, `docs/toys/tarpwrap.md`.
