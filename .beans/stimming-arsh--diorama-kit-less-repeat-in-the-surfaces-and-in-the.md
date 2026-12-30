---
# stimming-arsh
title: 'Diorama kit: less repeat in the surfaces, and in the road lines'
status: completed
type: task
priority: normal
created_at: 2026-12-28T03:30:14Z
updated_at: 2026-12-28T03:40:26Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "generally seek ways to reduce tiling on pbr textures -- also road lines etc"

Seen: a dotted repeat on the pale roofs, and even stripes on the guideway's sides. The surfaces are the kit's skin.ts, so all places change. Tell the Transit hub session first.

- [x] Break the repeat, and compare each place before and after
- [x] Road lines: worn, and not all the same

## Summary of Changes

makeSurfacesGL() has the option mixed: soft patches take the 2.4 m tile from other places. The kit turns it on; Albedo, the sorter and the vehicles keep the plain read. The rain marks on walls came back every 0.9 m, and now do not. Road paint is worn more in some stretches than in others.

Seen in Classic, Brussels, Mechelen and Commercial–Broadway. The first view of Commercial–Broadway took about 18.7 ms a frame against 16.2 before, at 1154 by 1820 pixels on a busy Mac. The TSL half has no such option yet.
