---
# stimming-y77g
title: 'Diorama kit: people and vehicles cast shadows from the street lamps'
status: in-progress
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-28T02:50:02Z
updated_at: 2026-12-28T02:54:06Z
parent: stimming-vjj3
---

Tom, 2026-12-27, asked what in Transit hub has no GI or ray tracing yet, and picked "Lamp shadows" first.

People and vehicles cast no shadow from the street lamps, so they float at night. The lamps' light stands on a grid of 1.5 m that is worked out once (`shared/diorama/soft.ts`), and only the big parts of the block cast in it.

Tom, 2026-12-27: "Yes, build it".

## Way

One shared module, `shared/diorama/lampshade.ts` ("Lamp shadows"), with its front, its Shader bench card, its wiring and its docs. A place asks for it with `lampshade` in `makeRays()`.

1. **Who may shade what.** `lampmap.ts` (pure) lists for each cell of the ground the lamps nearby, and the people and vehicles whose shadow may fall there, each frame.
2. **The rays.** The small picture of `screen.ts` already holds each point's place and side, at every level. One flat pass sends rays to the two lamps that light the point most: 8 to a lamp through the vehicles' triangles (`trace.ts`), and one through the figures of the people (`folk.ts`).
3. **The answer.** One number a point: how much of the lamps' light is left. It lies in a free channel of the picture that the materials read already, so no material reads one more texture.
4. **The light.** Each material multiplies `lampAt()` by it. A lamp is 50 cm wide, so a shadow gets softer with its length.

The plan was to use the picture of `shade.ts`. That one draws the whole block again and cost 4 ms at night.

A true shadow is faint, since the moon, the sky and the other lamps fill it. So the strength stands at 2.5 times (Dev row).

## Levels

High and Medium: two lamps a point. One lamp costs the same as two. Low: none.

## Not in it

- Headlamps, lit windows and shop fronts.
- Trees, poles and signs, at first. They stand still, so they can go in the grid later.
- Shadows in the wet street's mirror.

## Steps

- [x] Report it to the Shader bench chat before the first shader line
- [x] The table of lamps, with its test
- [x] The rays for vehicles and people, in Classic at night
- [x] Measure: 2.3 ms at Medium and 2.4 ms at High for a forced frame at night (1300 x 800, busy Mac). By day it does nothing
- [ ] Measure with the full crowd at dusk, in a free run
- [x] Front, bench card, wiring, docs, tests
- [x] Classic online
- [x] Tom's look: "Good, add them all" (2026-12-27)
- [x] Commercial–Broadway, Brussels and Mechelen, with a look at each at night. Commercial–Broadway has a strength of 1.4: its moon is weaker, so a true shadow shows more there
- [ ] Waterfront and the Drive, once lamps stand there
