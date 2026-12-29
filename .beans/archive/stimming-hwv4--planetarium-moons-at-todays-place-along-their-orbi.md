---
# stimming-hwv4
title: 'Planetarium: moons at today''s place along their orbits'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T01:56:22Z
updated_at: 2026-12-14T20:06:49Z
parent: stimming-f492
---


Tom, 2026-12-07: 'can these moons be placed on accurate realistic distances from their parent', then 'Go to all'.

Distances, sizes and periods were already true; the place along each orbit was a fixed spread. syncPhases() in world/satellites.ts sets each moon's start from JPL's mean longitude at J2000 (node + periapsis + mean anomaly), run on the sidereal period, against the world's Sun line (the world's longitude from JPL's Keplerian elements, Standish). Mars, Jupiter and Saturn now; Uranus, Neptune and Pluto join with their moons. Checked: the Galilean moons agree with Meeus's Lieske series within 2.5 degrees.

- [x] L0 per moon, from ssd.jpl.nasa.gov/sats/elem
- [x] syncPhases at boot in main.ts
- [x] Toy doc line
- [x] Committed and pushed
