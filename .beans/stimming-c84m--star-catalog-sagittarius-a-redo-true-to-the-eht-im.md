---
# stimming-c84m
title: 'Star catalog: Sagittarius A* redo, true to the EHT image'
status: completed
type: task
priority: normal
created_at: 2026-11-25T18:21:38Z
updated_at: 2026-12-07T04:41:53Z
parent: stimming-e35i
---

Tom, 2026-11-25: Sagittarius A* needs a redo to look as it is understood to look. Now it is drawn near edge on (tilt 0.18), the film look that Gargantua (stimming-9q7x) now owns. The 2022 EHT image shows a ring seen closer to face on.

- [x] Research the accepted look (EHT 2022, polarised 2024)
- [x] Retune the hole entry in sun.js: step 1, tilt 1.13, about 25 degrees from face on (Tom: good, commit it)
- [x] Tom's live look

## Research (Gemini via agy, 2026-12-06; Tom: the science, not one image)

- View: 20 to 30 degrees from pole on (EHT 2022 Paper V; GRAVITY 2018, 2023). Edge on is ruled out. The gas turns clockwise on the sky.
- Flow: a RIAF in the MAD state. No thin disc. A thick, transparent torus, H/R about 0.5. Electrons near 1e10 K.
- Dim: L/LEdd about 2e-9, 1,000 to 10,000 times dimmer than M87*.
- Ring: thick, width 30 to 50 percent of its size; mild Doppler asymmetry at this tilt. A thin photon ring inside; the inner shadow inside that.
- Change: it churns in 5 to 30 minutes. Hot spots orbit at 7 to 10 rg, at about 0.3 c, 45 to 70 minute periods. NIR flares 5 to 6 a day, 10 to 100 times; X-ray flares 1 to 3 a day.
- Jet: none seen. Winds carry off about 99 percent of the inflow.
- Colour: EHT orange is false colour. The thermal limit at 1e10 K is blue-white; the synchrotron tail reads amber to white, whiter in flares.
- Spin: not known; 0.5 to 0.9 is a fair default.

- 2026-12-06: step 2, the thick torus: riaf flag, no thin disc, a clear hot torus H/R 0.5 to the horizon, light r^-3.5 out to 14 radii, march every 0.3 radii. Tom: smooth, commit it. Next: flares and hot spots, then colour.

- 2026-12-06: step 3, flares: a hot spot 3.6 radii out rides the flow at the Kepler rate, rises 4 s, fades about 40 s, whiter; first 8 s into a visit, then every 45 to 120 s; Dev Flare light. Tom: good, commit it. Next: colour.

- 2026-12-06: step 4, colour: both ramps blue white (thermal, not the EHT false orange), the approaching side near white; halo and streaks cool blue. Tom: good, commit it.

## Summary of Changes

Sagittarius A* redone from the science (Gemini brief above), four steps, each judged live by Tom:
1. Tilt 1.13, about 25 degrees from face on.
2. A thick, clear hot flow (RIAF) and no thin disc; the march stops at 14 radii and steps every 0.3.
3. Flares: a hot spot 3.6 radii out rides the flow at the Kepler rate and fades (GRAVITY 2018).
4. Blue-white thermal colour; the approaching side near white.
