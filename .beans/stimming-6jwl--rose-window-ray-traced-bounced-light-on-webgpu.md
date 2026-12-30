---
# stimming-6jwl
title: 'Rose window: ray-traced bounced light on WebGPU'
status: in-progress
type: task
priority: normal
tags:
    - toy:rosewindow
created_at: 2026-12-24T06:15:31Z
updated_at: 2026-12-24T06:32:11Z
parent: stimming-e74b
---

Tom, 2026-12-23: "Start Rose window", after the ray-traced model on the Probe GI card (`stimming-v2hp`).

## Method

- The light runs on WebGPU (`shared/raygi.ts`). The rest of the toy stays on WebGL2, so the approved picture does not change.
- `rosewindow/rays.js` hands the light picture to the WebGL2 shade pass. It replaces only the Probe GI term.
- A browser with no WebGPU keeps Probe GI.
- The cathedral first. The café follows after Tom's look: its mirrors need more work in the module.

## Checklist

- [x] The cathedral's room and light in WGSL, with a test that holds both copies together
- [x] Ray-traced light in the three views, by sun, candles, moon and the candle order
- [x] A still room stops the rays; a moving sun shows no noise
- [x] Probe GI with no WebGPU, and after a lost device
- [x] Dev rows for Ray-traced GI, and a Model pick
- [x] Frame time on the laptop: 5.5 ms of GPU time while the sun moves, 7.5 ms with all candles lit, at 1668 x 1660
- [ ] Frame time on a phone
- [x] Docs follow the change
- [x] Tom's look at the cathedral (2026-12-23: "Looks right")
- [x] The café: its room and light in WGSL, with the mirrors in `shared/raygi.ts`
- [x] Frame time in the café: 5.5 ms while the sun moves, 7 to 8.5 ms with all lamps lit, 60 fps
- [x] Bug: after about six calm seconds the slow-frame watch took the 30 fps drift for slow frames. It dropped the rays and the sharpness, in both rooms
- [ ] Tom's look at the café

## Notes

- The light runs at 1 ray, 2 bounces, 0.35 of the size, 256 samples. At 2 rays and half size it cost 16 to 24 ms.
- It keeps the contact shade of the approved picture: without it the piers and pews looked flat.
- The café's light picture is 0.25 of the size (`rays` in `rooms/cafe.js`). Its field costs more, and 0.35 looks the same.
- A coarse baked distance grid in the module saved only 10 %, so it is not there.
- Touch screens keep Probe GI until a phone is measured.
