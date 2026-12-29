---
# stimming-m52e
title: 'Planetarium: Star Chart''s star in TSL for the far worlds'' host stars'
status: in-progress
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T06:56:38Z
updated_at: 2026-12-14T20:08:12Z
parent: stimming-f492
---


Tom (2026-12-06): 'for stars close to the object such as TrES-2b -- let's use the shader etc from star chart fully -- like let's get proper graphics in there'.

Port the Sun-like part of Star Chart's star (starchart/render.js SKY, STRAND_VS/FS, VOL; starchart/sun.js) to TSL in planetarium/src/world/star/, under a K mark. Hook into sun.ts. Both backends draw the same picture. No new assets.

## Steps (Tom judges each live)
- [x] Plan of step 1 for Tom
- [x] Step 1: the surface from the far world (granules, network, swirls, filaments, spots, faculae, limb darkening); one row per host star
- [x] Step 2: the rim (chromosphere, spicules, corona)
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

## Step 2 plan (sent to Tom, 2026-12-07)
- The billboard grows past the limb to where the corona fades: about 3.4 star radii, capped at 75 degrees from the star's centre.
- Each pixel finds its ray's closest point to the star. Its height above the limb, in Mm, sets the rim, so Star Chart's scale heights carry over (corona 55 and 360 Mm; chromosphere 3 to 12 Mm).
- The face runs only on pixels that hit the sphere. The rim costs two fbm and three value noises.
- Corona (hot channel): the inner corona with fine streamers, broad streamers; it turns with the star. Its colour is the star's Planck colour (scattered starlight).
- Chromosphere (cool channel): a thin bright rim, a ragged spicule fringe, the red glow at the face's edge. Colour open: H-alpha pink-red or Star Chart's cool ramp.
- Limb mix back to Star Chart's (Sun 0.12, Procyon and Sirius 0.1).
- Levels are Star Chart's: a visible halo, not true light.
- KELT-9 keeps Sirius's row: no chromosphere, a faint corona.
- Boil on screen time; reduced motion holds it. About 150 lines; tests for the ray's height and the billboard's reach.

## Step 2 as built (Tom, 2026-12-07: 'H-alpha pink-red', then 'Yes, commit')
- The billboard reaches 1,440 Mm over the limb, at most 75 degrees from the star's centre.
- Heights over the limb are in true Mm: the star's radius times 696.
- Chromosphere colour: Balmer lines, H-alpha five times H-beta, He I D3 faint, through the CIE 1931 observer.
- The corona keeps Star Chart's level: faint, mostly under the flare's glow.
- Derivatives stay outside the branches, for WGSL's uniformity rule.
