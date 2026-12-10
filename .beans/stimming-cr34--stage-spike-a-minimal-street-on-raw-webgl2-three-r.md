---
# stimming-cr34
title: 'Stage spike: a minimal street on raw WebGL2, three r187 WebGL and WebGPU'
status: completed
type: task
priority: high
tags:
    - lane:claude
    - score:26
    - strand:fx
created_at: 2026-12-08T05:06:22Z
updated_at: 2026-12-10T08:23:57Z
parent: stimming-rmap
blocked_by:
    - stimming-3gal
    - stimming-7xke
---

One builder, standard materials only, linear HDR. Ground, a wall, a lamp, sky. Colour and depth into the bench's raw pipeline; the same stage on the WebGPU canvas. Go or no-go from Tom.

- [x] Builder
- [x] Three paths
- [x] Tom: go (2026-12-10, "ok go")

## Spike result, 2026-12-09 (waiting for Tom: go or no-go)

fxlab/stage.js (one builder, standard materials and lights only) and fxlab/spike-stage.html (noindex). 7 of 7 checks pass in the in-app browser, console clean.

- A, raw WebGL2: three 0.170 draws the stage into a half-float target on the page's own context (`new WebGLRenderer({ canvas, context: gl })`); the raw pipeline reads colour and depth through `renderer.properties.get(target.texture).__webglTexture`. No GL error; depth varies; colour has content.
- B, three 0.186.1 WebGLRenderer, and C, WebGPURenderer: the same builder draws; mean luminance 72.2 on both. A reads 73.3 (1.5 % apart) with no tone map on any path.
- Not tested: raw WebGL2 sharing its context with three 0.186.1's WebGLRenderer (the lab's page imports three 0.170 for WebGL cards); r187 (0.187) itself is not in the repo, 0.186.1 stands in. HDR depth precision at long range; shadows; the stage inside a real card.

Recommendation: go. Then f5gv (Daytime) and 91ln (Clouds) take the Standard or Own switch.

## Summary of Changes

Spike merged as PR #152 (one builder, three render paths, 7 of 7 checks). Tom gave the go on 2026-12-10. The build-out continues in `stimming-rmap`'s children: qteo (street), w1xu (distance), e6vi (props), 7vlf (lighting); Daytime (f5gv) and Clouds (91ln) then take the Standard or Own switch.
