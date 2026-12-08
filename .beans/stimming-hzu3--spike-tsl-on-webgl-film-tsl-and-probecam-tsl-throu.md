---
# stimming-hzu3
title: 'Spike: TSL on WebGL, film-tsl and probecam-tsl through WebGLNodesHandler'
status: completed
type: task
priority: high
tags:
    - lane:claude
    - score:21
    - strand:r187
created_at: 2026-12-08T05:05:35Z
updated_at: 2026-12-08T05:26:48Z
parent: stimming-b8fm
blocked_by:
    - stimming-3gal
---

- [x] Run both on a WebGLRenderer at r187 (Film; probecam-tsl needs its own proof)
- [x] Report works, works in part or does not
- [x] Rescore the meld beans (none exist yet; the pair tasks take this result)

## Summary of Changes

Works in part. fxlab/spike-tsl-webgl.html on feature/stimming-b8fm: WebGLRenderer with WebGLNodesHandler draws a TSL node material and runs Film's RenderPipeline (a red grade in Film's pass shows). WebGPURenderer on its WebGL2 backend runs Film as well. Handler limits from its source: no MRT, no storage textures, no VSM shadows, no transmission, no automatic fog or environment update. A meld module can target TSL; each module proves itself on both renderers.
