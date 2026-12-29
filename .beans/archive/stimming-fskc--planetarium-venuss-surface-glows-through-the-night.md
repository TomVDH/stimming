---
# stimming-fskc
title: 'Planetarium: Venus''s surface glows through the night side under Near IR'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T06:50:28Z
updated_at: 2026-12-14T20:08:24Z
parent: stimming-f492
---


Tom, 2026-12-06: 'same for venus', then 'can we get venus surface too like titan etc'. venus.ts handed over by planetarium-worlds (cbab0d46).

The clouds hide the day side at every wavelength but radar. On the night side the hot ground (about 735 K) glows through the near-infrared windows near 1 µm (Venus Express VIRTIS; Parker Solar Probe WISPR, 2020 and 2021). Highlands are cooler, so they show darker; the clouds blur the glow over about 100 km.

- [x] Tom's yes for the map file: USGS Venus Magellan Global Topography 4641m v02 (GeoTIFF, 67 MB, public domain; cite Ford, Pettengill, Liu, Quigley)
- [x] Map: elevation, blurred, 2048 x 1024 WebP; CREDITS.md row
- [x] venus.ts: under Near IR the night side glows by temperature from elevation (lapse 8 K per km, Planck at 1 µm)
- [x] Check WebGPU and WebGL2 in the pane (glow 0.025; full to the terminator, fading over the first quarter of the lit side)
- [x] Tom judges it live (2026-12-07: "Good, commit")
- [x] Toy doc current; commit and push

## Summary of Changes

- `planetarium/maps/venus-relief.webp`: Magellan heights, -3000 to 11800 m, 2048 x 1024, blurred about 50 km; CREDITS.md row.
- `venus.ts`: under Near IR the night side glows by Planck at 1.01 um from the ground temperature (737 K, 8 K per km). Glow 0.025. Full to the terminator, gone a quarter into the lit side. Dimmer toward the limb.
- The ground map turns inside the cloud-tied globe at the 243-day rate.
- `main.ts`: makeVenus takes the Sun; venus.see(band) each frame.
- Checked in WebGPU and WebGL2.
