---
# stimming-5g67
title: 'Dépanneur: the store and buildings do not show on an iPhone'
status: completed
type: bug
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-26T11:11:38Z
updated_at: 2026-12-28T19:51:47Z
parent: stimming-sayr
---

Tom, 2026-12-26: "the store and buidlings did not at all load on mobile". iPhone 15, Safari: sky, smoke, falling snow and lit windows show; walls and ground snow do not.

The missing parts use lit materials that receive shadows. On the Mac, phone size draws them on WebGPU and WebGL2. The iPhone's own error is not known.

- [x] A readout behind `?report`: errors, failed pipelines, device features and limits
- [x] Tom runs `?report` and `?gl` on the iPhone
- [x] One fix, picked by the report
- [x] Remove `?report`; add the result to docs/toys/depanneur.md
- [x] Tom sees the store on the iPhone

## Cause, from the iPhone's report (2026-12-26)

Safari 26.6.1 refuses 28 of 70 pipelines: "The combined byte size of all variables in the private address space exceeds 8192 bytes". three.js declares each node variable of a fragment shader as private. The 24 lit shaders take 10,600 to 15,000 bytes. Chrome does not check the limit.

The tab also crashed on `?report`, on WebGPU. The crash has no known cause yet.

- [x] `takesLitShaders()` in view.ts tests for the limit; the toy starts on WebGL2 where it applies

## Summary of Changes

The toy starts on WebGL2 where the browser refuses the lit shaders. Tom, 2026-12-28, on the iPhone 15: "It shows and runs well". `?report` is gone. The cause of the tab crash on `?report`, on WebGPU, was not found; the iPhone no longer takes WebGPU here.
