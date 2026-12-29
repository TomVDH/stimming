---
# stimming-5gax
title: 'Planetarium: Io''s volcanic plumes'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T08:34:50Z
updated_at: 2026-12-14T20:07:32Z
parent: stimming-f492
---


Tom, 2026-12-06: 'io with the volcanos and spray etc'. Pele's and Prometheus's umbrella plumes over Io's limb, lit by the Sun, after Galileo's and New Horizons' photographs (Tvashtar, 2007). Io's sub-view is committed (stimming-qxgu).

## Checklist

- [x] Plumes at Pele and Prometheus, true heights (Pele about 300 km, Prometheus about 100 km)
- [x] Lit on the limb; faint against the disc
- [x] WebGL2 draws the same (one TSL graph)
- [x] Tom judges it live: "we are ALMOST there", then moved on to the lava glow
- [x] Toy doc current
- [x] Committed and pushed

## Summary of Changes

A ray-marched volume per plume (Tom: volumetrics that animate): a rising stem, a canopy with outward ribs, fallout snowing down, slow billows. Lit by the Sun with forward scatter.

## Rayleigh (Tom, 2026-12-07)

'proper rayleigh i nthe raymarched vplumes too', then 'Both good, commit'. Half the scatter is Rayleigh, per channel as wavelength to the -4, with its own phase; sunlight crossing the canopy loses blue.

## Shadows (Tom, 2026-12-07)

'add ashadows and massive scale haze to the plumes from above', then 'Shadows good, commit'. Each canopy shades the ground toward the anti-Sun side. The haze from above is next.

## Parked (2026-12-07)

- Haze veil from above: patch at side-session-notes/local_66431fa7-.../io-haze-wip.patch. It glowed on the night side; Tom rejected it.
- Plume self-shadow (four Sun steps per sample): patch at side-session-notes/local_66431fa7-.../io-plume-selfshadow.patch. Tom has not judged it.
- Steeple mountain: not started.
