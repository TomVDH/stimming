---
# stimming-9plz
title: 'Sonder: try the original room shading on one rasterized apartment'
status: completed
type: spike
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-22T22:31:31Z
updated_at: 2026-12-22T22:55:57Z
---

PR #212. Tom prefers the original shader. Test the same surface shading on real geometry first.

- [x] Bind real mesh hits to the original material and lighting logic.
- [x] Compare one apartment at the same light, seed and camera.
- [x] Check parallax and native cost and update the PR.

## Summary of Changes

`sonder/gpu/spike-interiors.html?gpu&surface` holds seed 7, suite B on floor 36. A draws real geometry. B runs the original living-room shader on the same curved bay. All other windows use Lite. The four-mode view still randomizes. PR #212 has the steps and numbers.

- Reuse the room kit’s lookup, paint, contact, lamp, doorway, cabinetry, upholstery and glass functions. Supply a raster hit in place of the furniture intersection loop. The hall beyond the opening still uses `rmBehind`. Small props have simpler finishes. The window can warp a ray but cannot bend a mesh silhouette.
- The first single pass lost to the original in close-up. Run depth and weave cutouts first, shade only equal depths and bind the contact boxes once. Keep the round profiles indexed. No extra full-size target.
- WebGPU 2000×1400, 15 completed frames after 3 warmups, median ms forward/reverse. Apartment 10.9/14.5 vs 64.4/63.7; Kitchen 20.3/12.2 vs 109.7/121.3; Lounge 12.2/15.6 vs 136.2/76.0. Repeat after loading Shader first: 7.5/7.2 vs 31.0/32.8; 7.2/7.4 vs 54.5/53.8; 7.2/7.4 vs 69.6/81.6. One detailed apartment only.
- Lite 282.5 MiB at 2000×1400. Mesh first +2.0 MiB / 426 ms (build 17, compile 220), Shader +0.4 MiB / 739 ms. Reverse setup at 2278×1672: Shader +1.1 MiB / 655 ms, mesh +1.3 MiB / 346 ms. A separate mesh-first setup at that size took 1686 ms (compile 1502). The first mode incurs common resource cost. An embedded reverse benchmark stalled; the top-level runs above completed.
- Build, syntax, diff and 105 tests passed (8 existing TODOs). The regression checks pendant occlusion from two angles and the cabinet hit. Scoped type check: no spike diagnostics, 45 existing elsewhere. Checked A/B and orbit in WebGPU, WebGL2 A/B and layouts at 375×812, 812×375 and 1280×800. Only the existing non-indexed tower warning.

NEXT: Tom compares Lounge and Kitchen before deciding whether to extend the experiment.
