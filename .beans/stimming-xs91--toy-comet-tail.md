---
# stimming-xs91
title: 'Toy: Comet tail'
status: in-progress
type: feature
priority: normal
tags:
    - toy:comet
created_at: 2026-12-13T10:24:06Z
updated_at: 2026-12-13T12:17:04Z
---

Idea 347, size S. Drag a comet round the sun; the tail always points away.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [ ] Ask Tom the opening questions
- [x] Open reference photos
- [x] Build an MVP and show it early
- [ ] Tom reviews

## Plan (draft, waits for Tom)

**Look.** A small hot sun at one side of a dark field. The comet: a bright nucleus in a green-white coma, and two tails. A straight blue ion tail points exactly away from the sun. A curved, warm-white dust tail trails behind on the orbit. Far out, the comet is a dim dot with no tail. Reference: Hale-Bopp, March 1997 (APOD 2005-05-22).

**Time idea.** One orbit is one life. Grab the comet and drag it; release, and it falls on a real Kepler ellipse from your throw. Near the sun it speeds up and the tails flare and lengthen; out at aphelion it slows, the tails die back to nothing. Dust you shed stays in space as a faint trail along the path you dragged.

**Interaction.** Drag the nucleus anywhere: the ion tail swings at once, the dust tail lags and curls (old dust keeps its old speed). Release to fling into orbit. Too close to the sun: it breaks into fragments, each with its own small tails.

**Technique.** Stack type Shader: raw WebGL2. Kepler motion and dust particles on the CPU (a few thousand points, simple per-particle physics: gravity minus radiation pressure). Ion tail as one shader streak. Bloom from `shared/glow.js`. TypeScript from the first commit.

**Reuse.** `shared/gl.js`, `shared/glow.js` (bloom chain), the shell and Signal Stim. Not reused: Star Chart, Deep Field, Planetarium (big catalog toys, three.js or heavy kits); Meteor is archived three.js with UnrealBloom. Orbits is a raw WebGL2 maths toy: check it before code for overlap of the orbit feel.

**Budget.** Under 1 MB, no assets. 30 fps on a phone. Idle: the comet keeps orbiting, so the loop drifts at 30 fps, then sleeps after 60 s.

**Risks.**
1. Overlap with Orbits (maths series) and the Out There band.
2. A dot on a black field can read too minimal; the tails must carry it.
3. Real orbit periods are long: time runs scaled, and the scale must feel natural.
4. Name check: "Comet tail" is generic, no brand issue.

## MVP (2026-12-13, not committed)

`comet/`: raw WebGL2, TypeScript. sim.ts (Kepler orbit, dust with light pressure, radial ion tail, break-up), render.ts (sky, points, bloom), sound.ts, main.ts.
- [ ] Tom's first look
- [ ] toys.json entry (shared file) and toy doc
- [ ] Scaffold commit

## Fidelity pass (Tom: all five, 2026-12-13)
- [x] Smooth tails: streaks and a 0.07 s fade buffer
- [x] Gas tail rays, waves, knots
- [x] Coma jets, sharp nucleus
- [x] Sun granules, spots, corona streamers
- [x] Dust: denser, warmer, colour by grain size
