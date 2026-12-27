---
# stimming-1oak
title: 'Environment: draw both Tornado alley object layers in one pass'
status: completed
type: task
priority: normal
created_at: 2026-12-27T00:41:58Z
updated_at: 2026-12-27T00:50:50Z
parent: stimming-sluc
---

Tom approved the shared/environment.js runner change after the distant storm pass (stimming-wudc). One draw per multi-layer pass on Tornado alley. Keep the picture and the order on each layer.

- [x] Check current runner and layer users. Only Tornado alley passes layer functions. Windows must retain one output to avoid the D3D11 freeze (stimming-azxj). Box probes still accumulate one output at a time.
- [x] Combine the object outputs and verify identical pixels.
- [x] Time the scene in the pane and open PR #248.

## Summary of Changes

One framebuffer per ordered set of two to four layers. It uses the same textures after a resize. Preserve single outputs for Windows, box probes, single or repeated layers, and larger sets.

M3 Pro, same WebGL2 context. Compared the main runner, the Windows path selected on Mac, and the combined draw. Identical frame bytes and identical front and back floats between both new paths. Checked 375 x 812, 812 x 375, 1280 x 720 and 1469 x 1021, vehicles, all passes, and reordered outputs. No GL errors. No Windows hardware check.

Three F4.5, glass off, 1469 x 1021. Object draws 26 to 13. Whole frame with one-pixel readback, medians in ms: 112.7 to 85.7 over 72 frames per path in alternating blocks of four. Alternating individual frames: 77.0 to 51.4, faster in 45 of 48 pairs. GPU load varied. The pane throttled animation callbacks. With the simulation advancing, six batches of 12 forced frames took 45 to 55 ms per frame. No sustained 30 fps claim.

Build, syntax and all six GLSL prune tests passed. Site check: 117 of 119 passed. Existing errors in generated shared/system-*.js and shaderbench/scenes/throughgl.ts:127.

Review of PR #248: output order matches framebuffer order, resize keeps the attachments, and the probe and Windows paths use one output. No blocking findings. A 1500 x 1200 live sample drew 112 frames in 5.01 s. The next had a 2.94 s gap between callbacks. Use paired results for comparison.
