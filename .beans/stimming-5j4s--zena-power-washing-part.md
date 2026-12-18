---
# stimming-5j4s
title: 'Zena: Wash mode, clean an office facade'
status: todo
type: feature
priority: normal
tags:
    - lane:claude
    - shelf:link
created_at: 2026-11-17T22:40:05Z
updated_at: 2026-12-18T19:46:41Z
parent: stimming-vk1p
---

Design with Tom before building.

Tom, 2026-11-17: one of the four parts. Tom, 2026-12-18: now a link-only mode under the hub (`drone/zd1000/`). Fly the drone up to an office facade and clean it with the Pressure washer's gameplay. The facade's rooms use Sonder's interior shading.

- Gameplay from Pressure washer (`washer/`): the fan jet cuts a crisp stripe; grime runs off; clean stone and glass show wet, then dry back; a picture hides under the dirt (a mural or a faded sign)
- Dirty glass hides the rooms. Clean glass shows interior-mapped offices from `shared/megacity/near/rooms.js` (Sonder's method)
- ZenaTech markets power washing on the IQ Square, tethered to ground water and power. A ground hose and tether reads true for the ZD1000 too
- A raycast from the nozzle to the facade UV paints the shared grime mask
- Hover hold near the wall matters: wind and the jet's recoil push the craft

Plan: docs/plans/zena-wash.md (Tom's yes, 2026-12-18). Rooms behind the glass (phase 5) wait for stimming-af4l. The grime code lives in this page; Pressure washer stays as it is.

## Checklist

- [x] Design talk with Tom
- [ ] Facade and office rooms
- [ ] Water reads the surface's height, porosity and joints, as in Pressure washer (phase 6)
- [x] Jet, nozzle and tether (phase 3, docs/plans/zena-wash-p3.md; fluid-smoke mist waits on stimming-y5dy)
- [x] Grime, wet and dry on the facade (phase 2, docs/plans/zena-wash-p2.md)
- [ ] Hidden picture
- [ ] Progress or score
- [ ] Sound: jet, splash, rotors near a wall
- [ ] Reduced motion; 1280 x 800, 375 x 812, 812 x 375; clean console
- [ ] Tom looks

- [x] Phase 1 spike built (docs/plans/zena-wash-p1.md): facade, drone moves, dirt and stamp, controls, placeholder jet, rotor sound. Tom looks next.
