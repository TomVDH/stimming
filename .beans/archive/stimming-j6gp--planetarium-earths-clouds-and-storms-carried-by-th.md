---
# stimming-j6gp
title: 'Planetarium: Earth''s clouds and storms carried by the fluid'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T05:31:57Z
updated_at: 2026-12-14T20:09:05Z
parent: stimming-aenj
---


Tom: 'earth has passive storms etc (pls these need to e improved with the dynamci cloud layer etc was that addressed at all?)'.

Earth's Blue Marble cloud map moves with flow.ts's fluid, the way Jupiter's Cassini map does. Storm cells ride with the moved clouds.

- [x] Propose the approach to Tom
- [x] Step 1: Earth's wind profile; the cloud map carried by the fluid (two copies, one phase)
- [x] Tom judges step 1 live
- [x] Step 2: hurricanes spin and travel (hurricanes.ts)
- [x] Tom judges step 2 live
- [x] Step 3: storm cells and cloud shadows follow the moved clouds
- [x] Tom judges step 3 live
- [x] docs/toys/planetarium.md current
- [x] Commit own hunks through tools/commit.sh

## Notes

- earthflow.ts uses flow.ts's calm, swirl and flow.last. Those are planetarium-jupiter's uncommitted hunks. Push only after Jupiter lands; it sends the hash.

- QA pane: Tom's stored world was titan and rate real; restore both after his verdict.

- Dev › Turn › Globe: Held stops the globe's turn; its clock and winds run on (Tom: 'can we lock rotation so we can test beter?'). Not stored.

- Flow-map try (two 12 h copies): Tom: 'doesnt seem to be very dynamic -- it just ripples and repeass?'. Replaced by true advection (MacCormack) of the cloud field.
- Pure advection marbles the map in 3 days. With a 1.5-day cloud life back to NASA's picture it stays softer and swirled, still smeary.

- Jupiter landed as bc651427; push is unblocked. Still waiting on Tom's verdict before commit.

- Tom: 'works a little but it needs to eb a bit sharepr and mroe realsitic -- clouds can also be thciker and whiter and we need hurricanse setc'. Order: sharper, then thicker and whiter, then hurricanes.
- Sharper: carried clouds thin from their edges (0.1 a day), NASA's clouds grow in over 4 h in drifting patches, no vorticity confinement. Cover holds near 0.11 over 5 days.

- Thicker and whiter: clouds.ts doubles the optical depth (THICK = 2); Dev › Clouds hint now says 1 is twice NASA's map.

- Hurricanes (hurricanes.ts): three storms in distinct basins, tracks west, poleward, then east; 8-day life; 25 m/s at 300 km spins the clouds; each feeds a core, an eye and two log-spiral bands into the cloud field.

- Lightning: earthflow writes a 120 x 60 cell map (cell mean, ~22° region mean) each step; storms.ts reads it. Hurricane cores pass the storm test. Doc updated.

## Summary of Changes

Earth's clouds are a field the winds carry (earthflow.ts): flow.ts's fluid on Earth's zonal winds, MacCormack advection, carried clouds thin, NASA's map regrows in drifting patches, clouds twice as thick. Three hurricanes travel and spin (hurricanes.ts). Lightning reads a per-step cell map of the carried clouds. Dev › Turn › Globe holds the globe still for testing. Tom: 'Yes, commit'.
