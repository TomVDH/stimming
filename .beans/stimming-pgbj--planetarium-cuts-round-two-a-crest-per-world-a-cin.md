---
# stimming-pgbj
title: 'Planetarium: cuts round two: a crest per world, a cinematic shot where it earns one'
status: todo
type: feature
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T07:09:56Z
updated_at: 2026-12-14T20:10:00Z
parent: stimming-f492
---


Tom, 2026-12-07: 'make subchat / beans for all the planetary cuts -- we have the full body view -- zoom out of course -- we can orbit -- now we want a nice crest -- and a villeneuvian / nolanesque shot for the planets that deserve it'.

Each world has two cuts now, after famous photographs (planetarium/src/view/cuts.ts). This round adds, per world:
- Crest: the limb's arc across the frame, the light rising over it; a long lens, slow and heavy.
- Cinematic: a Villeneuve or Nolan shot, scale and silence, for the worlds that earn one. Tom picks which.

One world at a time; Tom judges each cut live. The child beans hold each world's proposal.

Tom, 2026-12-07: 'okay -- and then our probe image cuts as well -- add them to it'; then 'NO DONT BUILD THE CUTS YET -- JSUT THE PROBE CUTS IS OK'; then, on the photos: 'at least stay FUCKING CONSISTENT'.
- Crest and cinematic cuts wait. Only the probe image cuts are built now.
- Probe image cut: the world framed as its intro photo, with that probe's camera and band on while the cut holds. It uses the same photo, camera, band and pose as the intro: FIRST in view/firstlight.ts. It never picks its own photo.
- A probe cut needs a posed FIRST entry (the test checks it). The rest follow the intros session's picks.
- [x] Jupiter: Voyager 1, PIA01509 (Tom, 2026-12-07: 'Good, commit')
- [x] Earth: Apollo 17, the Blue Marble (Tom, 2026-12-07: 'Good, commit')
- [ ] The Moon: Luna 3. Built and checked, taken out at wrap-up; waits for Tom's yes (stimming-gs7q).
- [ ] Venus: Mariner 10. Its pose is committed; waits for Tom's yes (stimming-l9ah).

## Parked (2026-12-07)

Wrap-up on Tom's order. Done: the probe cuts for Jupiter (c5aef6e7) and Earth (dd187b3b). Open: the Moon's and Venus's probe cuts wait for Tom's yes; the crest and cinematic cuts wait for Tom.
