---
# stimming-tktm
title: 'Sonder: explore a PSX-style look'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-18T00:09:23Z
updated_at: 2026-12-18T00:19:49Z
parent: stimming-msj1
---


Tom, 2026-12-17: 'make a new subchat fable and a bean to explore PSX style graphics and rendering for this toy'.

- [ ] Study what makes the PlayStation look: low resolution, vertex snap, affine texture warp, 15-bit colour with ordered dither, no filtering, short fog, baked vertex light
- [ ] First running look in Sonder behind `?psx`, shown to Tom early
- [ ] Which parts suit Sonder, which hurt it (rooms are ray-cast, not textured boxes)
- [ ] Cost and speed next to the normal look
- [ ] Recommendation: a look in the menu, a shared effect with a card, or drop it

## Paused (Tom, 2026-12-17)

Tom steered it: 'more of a juancornella type look'. Read as Joan Cornella: flat, bright gouache colour. Not confirmed by Tom.

Works behind ?psx (sonder/psx.js, sonder/psx-patch.js, hooks in main.js): about 250 lines, snapped corners, 15-bit colour with dither, ink line, flat rooms, sky, facade and clothed figures. Dev group: Console look.
Not done: frame time next to the normal look (?bench, then ?bench&psx), the recommendation, Tom's verdict.
Known fault: psDress has the wrong list of seated figures; it must be 13, 15, 18, 27, 28, 33, 36, 37.
