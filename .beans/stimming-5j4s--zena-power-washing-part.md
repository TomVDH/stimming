---
# stimming-5j4s
title: 'Zena: Wash mode, clean an office facade'
status: in-progress
type: feature
priority: normal
tags:
    - lane:claude
    - shelf:link
    - toy:drone
created_at: 2026-11-17T22:40:05Z
updated_at: 2026-12-18T22:32:17Z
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
- [x] Facade and office rooms
- [x] Increase contrast between warm deposits and blue washed glass.
- [x] Golden hour: low amber key, shared sky and brighter offices.
- [x] Mineral scale and sill moss resist run-off. Correct the initial dirt orientation.
- [x] Switch views: Chase, Nozzle, Survey.
- [x] Show floor progress and restore completed panes on return until Reset.
- [x] Start washing while the mist compiles. Check the floor strip at all three sizes.
- [ ] Water reads the surface's height, porosity and joints, as in Pressure washer (phase 6)
- [x] Jet, nozzle and tether (phase 3, docs/plans/zena-wash-p3.md; fluid-smoke mist waits on stimming-y5dy)
- [x] Grime, wet and dry on the facade (phase 2, docs/plans/zena-wash-p2.md)
- [ ] Hidden picture
- [x] Per-pane completion at 97% (stimming-iqy8)
- [x] Four nozzle choices, keys 1 to 4 and Shift for precision hover.
- [ ] Tom tries the nozzles and completion cue.
- [ ] Sound: jet, splash, rotors near a wall
- [ ] Reduced motion; 1280 x 800, 375 x 812, 812 x 375; clean console
- [ ] Tom looks

- [x] Phase 1 spike built (docs/plans/zena-wash-p1.md): facade, drone moves, dirt and stamp, controls, placeholder jet, rotor sound. Tom looks next.


## Look pass, 2026-12-18 (handoff)

Plan and state: `docs/plans/zena-wash-look.md`. Commits on main from `3798dee9f` (restore point) on.

- [x] Restore point committed and pushed
- [x] Taller floors: 4.4 m, 1.4 m spandrel band, 3 m square panes, deep sill ledges, fins; rooms and tests follow
- [x] Street cube with parallax lookup; planar mirror only for layer 1 (drone, hose, spray); no reflection gaps
- [x] Towers as curtain-wall glass and punched stone
- [x] Grime as a scattering film; spandrel dirtier less
- [x] Cube fainter and softer; blinds; brighter offices
- [ ] Tom looks: street strength (`fres` F0, `mirrorK`), grime strength, blank bay, blind share
- [ ] Controls and presentation (not started)
- [ ] Dev sheet rows for the cube and grime values
- [ ] Optional: neighbour sun shadow across the wall, bird droppings

NEXT: Tom looks at `http://localhost:8000/drone/zd1000/wash/?dev` (add `&clean` for a clean wall) and sets the strengths above.
Tests: `node --test tests/zena-wash.test.mjs` 41 pass. Full `npm test` has 3 failures outside Wash (devwires, leaf tree, query-flags doc); none touch these files.
Left alone on purpose: `drone/zd1000/wash/bake-test.html`, `shared/stormsea.js`, and source-map comments in `shared/menu/controls.js` and `shared/slowtv.js`.


Tom, 2026-12-18, end of day:
- Live by link: https://tomvdh.github.io/stimming/drone/zd1000/wash/ (noindex, not in the menus).
- Done: endless tower, Sonder rooms, street cube, glass look, point-and-paint controls, the cleaning fix (no scissor), the face easter egg in one pane.
- Next, as tasks: stimming-iqy8 (pane glint and chime), stimming-rcph (first-run hint), stimming-udta (jet sound), stimming-4n1c (face life), stimming-8vfr (phone pass), stimming-pena (hidden picture).
- Triage: stimming-j9ti (boxed map passes for phones).
