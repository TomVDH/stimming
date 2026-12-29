---
# stimming-msj1
title: 'Sonder: Vancouver towers at night, every window a home'
status: in-progress
type: feature
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-14T06:29:46Z
updated_at: 2026-12-17T10:46:30Z
---


New Lab toy from docs/superpowers/specs/2026-12-13-sonder-design.md. Plan: docs/superpowers/plans/2026-12-13-sonder.md

- [x] Intro emblem from the live icon; promoted to the main shelf as alpha 0.1 (Tom, 2026-12-14)

## Round of 2026-12-14

- [x] City sound by height, muted by default, 25% quieter
- [x] Spatial rain and snow; roof with lamps and gear; street glow only
- [x] Dev rows in groups, Copy JSON, Reset all; Tom's film and sky values as defaults
- [x] Drag up and down ignores side slips; a held drag keeps climbing
- [x] Tap: shutter. Hold: light. Twice: party. Three times: light show, back after 10 s
- [x] No control in the bar
- [x] Fix: a climb doubled the frame loop and ran time backwards

## Lead chat and open work, 2026-12-17

Tom: one chat leads Sonder and takes in the results of all the others. Work starts from `main`.

Open, collected from the other chats:

- Waits for Tom: remodel the balcony laundry rack, grill, bins and board (shared edit; screenshots first).
- Floor plans (`stimming-3nk2`): blank walls, core from podium to roof, balcony doors; thin baths on slim and pair; the stepped penthouse crosses a bedroom.
- Open kitchens: the counter and cupboards stretch the full width of a wide corner room.
- Speed (`stimming-guov`, `stimming-nb95`): bench rows on high and low; dark rooms skip fixtures; hide decor per face.
- Light: the aquarium tints its room; hall lights come on first.
- Contact sheet: broken dog, repeated plants and dressers, flat back-wall pieces, box grill and bins.

Reported by the other chats after the hand-over (their findings, not checked here):

- Tom decides: the wall colour list (release plan 2.1), the skyline landmarks (6.4), whether day mode stays out (`stimming-e9st`).
- Tom's yes first: hide decor per face (1.5; own bean, `shared/megacity/vancouver.js`). The dark-room fixture skip (1.2) waits for Tom's look.
- Tom, 2026-12-15: "weird building stacking that doesn't make sense". No place given, not traced.
- Tom, 2026-12-15: "bake near towers". Not built. Plan: draw the hero's glass to a full-size target, a quarter per frame. Measure on `main` first.
- Frame time before PR 176 (pane, 1440x1233, 250 mm): 11 ms; 5.1 ms without the near towers' glass. The hero's glass costs about 5.2 ms, each neighbour's about 0.2 ms.
- Not seen on screen yet: the lit roof (pavers, path lights, crown line), the dial's series label, the even deal.
- Clouds: `skClouds()` in `shared/sky.js`, about 0.5 ms (noisy). Rejected: the `clouddeck.ts` march, 3 to 5 ms, lit from above, and its smoothing resets under the camera sway.
- Haze: keep `skHaze`. Tarp wrap's lamp glow is not shared; moving it to `shared/` needs Tom's yes.
