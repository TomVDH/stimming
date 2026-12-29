---
# stimming-ank0
title: 'Deep Field: the Cartwheel'
status: todo
type: task
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-07T06:37:16Z
updated_at: 2026-12-14T20:10:45Z
parent: stimming-nps0
---


A ring galaxy made by a head-on collision about 200 to 300 million years ago.

Facts (https://en.wikipedia.org/wiki/Cartwheel_Galaxy):
- 57.69 kpc across (D25); about 132 to 150 Mpc away.
- The outer ring: massive ongoing star formation from compressed gas and dust; circular speed 217 km/s.
- An inner ring round the centre, with a ring of dark dust.
- Several spokes join the inner ring to the outer ring.
- Many black-hole X-ray binaries along the rim.
- Companions: G1 (PGC 2249, a small blue irregular) and G2 (PGC 2252, a yellow compact spiral) close by; G3, the likely intruder, about 88 kpc away, tied by an HI tail.

Build notes: reuse ring.ts (Hoag's Object) for the outer ring; new parts for the spokes and the inner dust ring. G1 and G2 can use the companion part.

- [ ] Spec, tilt and stops
- [ ] Outer ring, inner ring with dust, spokes
- [ ] Tray glyph
- [ ] Toy doc rows current

## Tom's verdict (2026-12-06)

The surface build looks bad. Tom: 'we want neat and fiercely impressive volumetrics, which we can bake after'.

Direction:
- March the ring as a volume: a thin, lopsided torus of gas and young stars, with knots and dust that have depth.
- The spokes and the inner dust ring are volumes as well, not flat bands.
- Bake the volume into a 3D texture after the look is approved.
- The volume build replaces the flat ring.ts surface for the Cartwheel. Hoag's Object uses the same ring.ts and needs a look after this change.

Tom (2026-12-07): 'put it in'. The surface build is committed to main as a stand-in: the Cartwheel spec (tilt 35, stops, offset ring, lop, 11 spokes), the tray glyph, and the shared ring.ts changes. The volume build replaces it.
