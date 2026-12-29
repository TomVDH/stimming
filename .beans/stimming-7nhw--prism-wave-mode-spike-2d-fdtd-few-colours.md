---
# stimming-7nhw
title: 'Prism: wave mode spike (2D FDTD, few colours)'
status: in-progress
type: task
priority: normal
tags:
    - toy:prism
created_at: 2026-12-14T06:08:11Z
updated_at: 2026-12-14T20:06:24Z
parent: stimming-mu4k
---

Spike. Can a GPU 2D wave solver show Prism's light as waves at an interactive cost? Standalone page prism/wavespike.html, raw WebGL2, one prism, 8 wavelengths, progressive. Answer: settle time, look, cost. Tom, 2026-12-13: 'lets do a mini spike first'.

- [x] Solver: Ez/Hx/Hy, sponge edges, beam source
- [x] Prism as an index map, n by wavelength
- [x] Time-averaged intensity per colour, summed to colour
- [x] Check in the pane, report cost and look

## Findings

- 640 x 400 cells, 9 wavelengths, 2160 steps each: settles in 1.8 s with the pane in front (12 s when the pane runs in the background, frame-capped).
- GPU cost is small; the step count per frame sets the settle time.
- The look: a white beam in, a colour fan out, interference fringes where the reflected beam crosses the incoming one, soft diffraction at the apex.
- A beam narrower than about 3 wavelengths spreads too much; sigma 26 cells (about 2 wavelengths) holds.
- Real dispersion is too small at this scale; n runs 1.44 + 0.1 (550/l)^2.
