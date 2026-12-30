---
# stimming-ua5t
title: 'Dépanneur: profile Film and reduce the cost per frame'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-22T21:25:06Z
updated_at: 2026-12-22T21:36:07Z
parent: stimming-sayr
---

Tom wants a performance pass on the corner. Keep the look, controls and saved settings.

- [x] Measure CPU, GPU and frame pacing
- [ ] Cut measured bottlenecks
- [x] Check both renderers, compare and update PR #217

- [x] Raise the café and doorbell, and give the wind a darker bass tone

## Summary of Changes

The fog camera skips lights. At the same size, 509 draws fell to 393 and 3.01 million triangles to 2.25 million. WebGPU caps its queue at two frames. Slow frames reduce the pixel budget in stages. Film reached 29.8 to 30 fps at 1057 x 699 on WebGPU and 24 fps in one WebGL2 check. The pane also saw long stalls. Raised the café and the bell and softened the wind with a bass shelf. Verified all three together in the browser.

NEXT: Tom checks Film pacing and the street mix in PR #217.
