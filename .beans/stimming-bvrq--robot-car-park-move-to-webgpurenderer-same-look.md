---
# stimming-bvrq
title: 'Robot car park: move to WebGPURenderer, same look'
status: completed
type: task
tags:
    - toy:carpark
created_at: 2026-12-23T20:39:15Z
updated_at: 2026-12-23T20:39:15Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "Start WebGPU". GI (`stimming-eam3`) needs it. The look stays the same.

- [x] Renderer, camera, intro and importmap on three.js 0.186.1, with the WebGL2 backend as fallback
- [x] Steel, concrete, zinc and chains on `shared/surfaces.ts`
- [x] Lamps, beacon and headlights in TSL
- [x] Cars on `shared/cars-tsl.ts`; the cutaway in TSL
- [x] Haze on `shared/fogvolume-tsl.ts`; Film on `shared/film-tsl.ts`
- [x] Front, side and back match the WebGL look; idle, Film and the phone size checked
- [x] Docs

## Summary of Changes

- The toy runs on `WebGPURenderer` 0.186.1. WebGL2 is the fallback, and `?gl` forces it.
- Lamps, beacon and headlights are one light type of the renderer. The haze goes over the finished scene.
- Front, side, back and close views match the WebGL build: 1 to 3 levels of 255 in each region.
- A fetch at 2528 x 1568: 9 ms a frame (median) and 18 ms at p90. The WebGL build took 17 and 33 ms.
- The first frame comes later: about 8 s against 5 s, one load each in the app's pane.
- An idle page asks for no frames, in Lively and in Film.
- Not tested live: reduced motion.
