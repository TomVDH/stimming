---
# stimming-mggi
title: 'Albedo: select past clouds, FX lab scenes and toy versions'
status: completed
type: feature
priority: normal
tags:
    - toy:albedo
created_at: 2026-12-22T23:31:47Z
updated_at: 2026-12-23T00:04:02Z
parent: stimming-vqjw
---

Tom wants to recover clouds he saw in earlier iterations. Use actual git revisions and keep the current opening.
- [x] Identify distinct cloud versions and looks.
- [x] Offer historical Albedo and Clouds builds from the lab and toy.
- [x] Verify historical views, controls and return to current.

- [x] Retain the faint FX lab city for comparison and give the new lab view more depth (Tom, screenshot).

## Summary of Changes

The local scene archive now holds six earlier Albedo lab scenes and eight toy renderers. The Albedo cards have a Version picker. The toy links its eight builds from Dev > Versions. Scene changes keep the time and framing, restore the right controls and release the old scene. First clouds opens at time 0, 30% cover and 6x speed. Try Gold or set pattern 3 and cover 0.5.

The live lab city faces its normals toward the eye instead of trusting the winding on opposite box faces. Reduced wall fill, street bounce and glass reflectance separate the towers from the haze. Shared weather keeps the prior city for comparison.

Built the site and local archive. All 34 focused tests and the scene type check passed. Root and strict Albedo diagnostics match the preceding branch. Checked all versions in the in-app browser, including WebGPU and WebGL2 scene changes, the previous and current skyline at the same zoom, the Weather switch to Road and back, and the return to the current toy. Checked controls at 1280 x 800, 375 x 812 and 812 x 375.

Merged into the scoped PR in 8a9b00082 with reachable archive commits.
