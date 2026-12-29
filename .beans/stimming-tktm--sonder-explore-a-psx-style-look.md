---
# stimming-tktm
title: 'Sonder: explore a PSX-style look'
status: in-progress
type: spike
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-18T00:09:23Z
updated_at: 2026-12-20T06:46:01Z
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

## Plain night look (Tom, 2026-12-19: 'Go on without it')

Tom wants 'joan estrella -- like pixel vertex snapping -- nighttime psx graphics'. No public work by that name was found; Tom said to go on without the reference.
The flat gouache colours, the clothed figures, the flat sky and facade are removed. Kept: 240 lines, snapped corners, 15-bit colour with the console's dither, room points on 8 cm squares, light in six steps, plain dark glass, fog at 2.5 times the haze and 0.3 of its colour. The ink line stays as a Dev row at 0.
Not done: frame time (a bench run needs a slot from Tom), the recommendation, Tom's verdict on the picture in motion.
