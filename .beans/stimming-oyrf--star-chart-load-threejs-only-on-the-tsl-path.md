---
# stimming-oyrf
title: 'Star Chart: load three.js only on the ?tsl path'
status: completed
type: bug
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-14T05:29:50Z
updated_at: 2026-12-14T20:08:54Z
parent: stimming-d3t9
---

main.ts imports gpu/render.ts statically; shared/star/noise.js pulls three/tsl, so every visit fetches about 1.24 MB of three.js (webgpu, core, tsl) that the default raw WebGL2 path never uses. Found in the Out there exploration (____reviews/outthere/starchart.md, problem 1).

- [x] Dynamic import of ./gpu/render.ts (and anything else that pulls three) inside the TSL branch
- [x] Default ?dev load: no three.js request in the network list
- [x] ?tsl, ?tsl&gl and ?tsl&gpu still start
- [x] npm run check passes for starchart
- [x] Toy doc line fixed if one becomes false

## Summary of Changes

The only static three.js import on the default path was shared/star/noise.js, imported by gpu/render.ts. The toy build does not split chunks, so a lazy import of gpu/render.ts in main.ts changes nothing. gpu/render.ts now imports the noise with await import() inside makeGpuRender. main.ts is unchanged. Checked in the Browser pane: ?dev loads no three.js; ?tsl, ?tsl&gl and ?tsl&gpu start with a clean console. No doc line became false.
