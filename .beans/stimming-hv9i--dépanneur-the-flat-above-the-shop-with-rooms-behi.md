---
# stimming-hv9i
title: 'Dépanneur: the flat above the shop, with rooms behind its windows'
status: completed
type: task
tags:
    - toy:depanneur
created_at: 2026-12-20T08:07:35Z
updated_at: 2026-12-20T08:07:35Z
parent: stimming-sayr
---

Tom, 2026-12-19: "for the building, the dep interior etc (we will make use of sonder shaders for apartments above (the interior dimensions kind of thing etc)".

## Checklist

- [x] Read how the room module is called
- [x] Model the upper storey in depanneur/src/scene/building.ts
- [x] Put the light rooms behind the windows
- [x] Tom decides: a rooms group in shared/devrows.js and fx-presets.js (own bean)
- [x] Check the seven views on WebGPU and ?gl; load time and frame cost
- [x] Type check, tests, docs, pictures to Tom

## Findings, 2026-12-20 (read from the source; nothing built or measured)

- The light rooms (`makeRooms(...).lite`) need no change in shared/. Use `makeRoomBook`, `planRooms` (vancouver.js), one flat mesh for each window, and `roomUniforms` in `mesh.userData.rooms`.
- Grid: floor at HOUSE.floor2, floor height 3, sill 0.9. The glass then runs from 4.5 to 6.28 m.
- The light rooms have walls, lamp, blinds, curtains and a blue TV glow. Furniture, the TV picture and a person need the full rooms: 7.1 s to compile in Sonder, against 0.35 s.
- origin/main has a newer rooms module: `rooms.material` became `rooms.full(use)`. `rooms.lite` keeps its name.
- Set `GLASS.city` to 0: without a city cube the glass mirrors a band of towers.

## Summary of Changes

- `scene/building.ts` models the corner building round the shop. `scene/street.ts` no longer holds it.
- `scene/flat.ts` holds the flat as numbers. `scene/rooms.ts` puts Sonder's light rooms behind its windows.
- The cornice line stays at `HOUSE.h`. Its lip hangs there, 0.34 m out from the wall.
- Checked in seven views on WebGPU and on WebGL2. The only console error is the missing `shared/favicons/depanneur.png`.
- Light rooms: about 1 ms a frame, 950 KB in the background. Full rooms: 1.4 ms more, and 20 s to compile.
- The newer rooms modules on `main` work with no change here.
- Tom, 2026-12-20: "Keep light rooms". The full rooms stay out.
