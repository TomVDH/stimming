---
# stimming-y77g
title: 'Diorama kit: people and vehicles cast shadows from the street lamps'
status: todo
type: task
created_at: 2026-12-28T02:50:02Z
updated_at: 2026-12-28T02:50:02Z
parent: stimming-vjj3
---

Tom, 2026-12-27, asked what in Transit hub has no GI or ray tracing yet, and picked "Lamp shadows" first.

People and vehicles cast no shadow from the street lamps, so they float at night. The lamps' light stands on a grid of 1.5 m that is worked out once (`shared/diorama/soft.ts`), and only the big parts of the block cast in it.

## Way

One shared module, `shared/diorama/lampshade.ts` ("Lamp shadows"), with its front, its Shader bench card, its wiring and its docs. Each place with lamps gets it through `makeLight()`, with no code of its own.

1. **Which lamp.** A flat table over the block, worked out once: for each cell of about 2 m, the two lamps that light it most, and their share of all the lamps' light there. It reads the places from `makeLamps().source`, and leaves out a lamp that a big part hides.
2. **The rays.** The half-size picture of `shade.ts` already holds each point's place and side. At night it stands idle: the moon is too weak for its rays. The same pass sends one ray to each of the two lamps, through the triangles of the vehicles (`trace.ts`) and the figures of the people (`folk.ts`).
3. **The answer.** One number a point: how much of the lamps' light is left. It goes in a free channel of the picture that `shade.ts` already gives, so no material reads one more texture (limit 16, now 13).
4. **The light.** Each material multiplies `lampAt()` by it. The shadow gets softer with its length, since a lamp head is about 60 cm wide.

A person of 1.8 m under a lamp at 8 m throws a shadow of about 0.3 m for each metre to the lamp. So only people and vehicles within a few metres of a point count, and a table of cells of 2 m lists them each frame.

## Levels

- High: two lamps a point.
- Medium: one lamp a point, only if the measure says that it costs less than 2 ms.
- Low: none.

## Not in it

- Headlamps, lit windows and shop fronts.
- Trees, poles and signs, at first. They stand still, so they can go in the grid later.
- Shadows in the wet street's mirror.

## Steps

- [ ] Report it to the Shader bench chat before the first shader line
- [ ] The table of lamps, with its test
- [ ] The rays for vehicles, then for people, in Classic at night on this Mac only
- [ ] Measure at High and Medium: night, dusk, a full crowd, and rain, against the picture without it
- [ ] Compare by day: nothing may change
- [ ] Front, bench card, wiring, docs, tests
- [ ] Classic online, and Tom's look
- [ ] The other places with lamps, one push, a look at each

## Risks

- A full crowd near one lamp: a cell lists 8 people at most, as for the sun.
- A step in the shadow where the nearest lamp changes. The two shares fade into each other over a cell.
- Many lamps close together, such as platforms: two of them hold too little of the light, so the shadow stays weak there. That is also what is true.
