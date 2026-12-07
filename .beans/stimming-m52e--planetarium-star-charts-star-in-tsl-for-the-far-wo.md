---
# stimming-m52e
title: 'Planetarium: Star Chart''s star in TSL for the far worlds'' host stars'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T06:56:38Z
updated_at: 2026-12-07T07:24:01Z
parent: stimming-f492
---

Tom (2026-12-06): 'for stars close to the object such as TrES-2b -- let's use the shader etc from star chart fully -- like let's get proper graphics in there'.

Port the Sun-like part of Star Chart's star (starchart/render.js SKY, STRAND_VS/FS, VOL; starchart/sun.js) to TSL in planetarium/src/world/star/, under a K mark. Hook into sun.ts. Both backends draw the same picture. No new assets.

## Steps (Tom judges each live)
- [x] Plan of step 1 for Tom
- [x] Step 1: the surface from the far world (granules, network, swirls, filaments, spots, faculae, limb darkening); one row per host star
- [ ] Step 2: the rim (chromosphere, spicules, corona)
- [ ] Step 3: loops, prominences, flares
- [ ] Toy doc updated in each commit

## Step 1 plan (sent to Tom, 2026-12-06)
- The billboard disc in sun.ts keeps its place and size; a far star's disc takes Star Chart's surface in TSL (star/noise.ts, star/surface.ts, star/rows.ts).
- Granules, supergranule network, swirls, filaments, spot groups with faculae, limb darkening. Still fields baked once per star (2048 x 1024, as SBAKE); moving fields live; detail fades where a pixel outgrows it.
- Rows from Star Chart's: TrES-2 and LTT 9779 the Sun's, WASP-12 Procyon's (F), KELT-9 Sirius's (smooth, fast spin).
- Boil in screen time; spin on the toy's clock; reduced motion holds the boil.
- Open: colour, Planck ramp or Star Chart's ramps (Tom's pick).

## Step 1 as built (Tom, 2026-12-07: 'Yes, commit')
- The colour is the Planck ramp (Tom's pick); the tones are Star Chart's film curve and its Sun ramp's light. Every face takes base light 3; the limb mix is 0 until the corona.
- The still fields are computed live, not baked: no render target.
- The disc faces its own sight line; a ray per pixel to the sphere.
- The star turns once per its day; its axis tilts from the orbit pole by the measured angle.
