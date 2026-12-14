---
# stimming-dut9
title: 'Sea: the mesh shows through the slope-map normals (seam back since v29)'
status: in-progress
type: bug
created_at: 2026-12-14T10:04:04Z
updated_at: 2026-12-14T10:04:04Z
parent: stimming-380j
---

Tom, 2026-12-14: 'THE SEAM IS BACK'. v29 took the pixel footprint from dFdx(vP). On the displaced mesh that value steps at each triangle edge, so the slope maps' mip stepped too, and the mesh and its ring edges showed. Seen in the pane as facets in a footprint debug view.

- [x] Surface: footprint from the view slope (mpp / |d.y|), same clamp; SEA_VERSION 32
- [x] Checks: tsc, tests, pane
- [ ] Tom judges
