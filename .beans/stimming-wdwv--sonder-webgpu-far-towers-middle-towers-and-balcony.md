---
# stimming-wdwv
title: 'Sonder WebGPU: far towers, middle towers and balcony figures as TSL modules'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-18T21:55:16Z
updated_at: 2026-12-19T12:40:58Z
parent: stimming-46nv
---


Slice D of docs/plans/sonder-webgpu.md. Sonnet.
- [x] sonder/gpu/far.js (FAR_FS and rmFarWindow)
- [x] sonder/gpu/folk.js (FOLK_FS)
- [x] String lights and balcony props keep their look (halos as instanced quads in folk.js)
- [x] A lab page shows each (lab-far.html: figures, lights, grain, far; WebGPU and ?gl)

- [x] sonder/gpu/surface.js (surfacePatch grain, asked by lead chat)

## Summary of Changes

Four modules in sonder/gpu/: far.js (far and middle towers, one node material), folk.js (balcony figures, string-light halos as instanced quads), surface.js (concrete, metal and wall grain). lab-far.html shows each on WebGPU and ?gl. Not done: side-by-side pixel parity with the WebGL toy; the haze is a local skHaze until slice C's twin lands (pass opts.haze).

- [x] sonder/gpu/farfield.js: the far field assembly (middle and far instances, beacons) on far.js

- [x] Far slices share one compiled shader (no InstancedMesh)
- [x] Horizon Megacity and its two turned copies (farcity.js)
