---
# stimming-e12x
title: 'Prism: table zoom and pan'
status: completed
type: task
priority: normal
tags:
    - toy:prism
created_at: 2026-11-09T20:35:03Z
updated_at: 2026-12-14T20:09:18Z
parent: stimming-ubwe
---


Tom's fourth light-table UX slice (2026-11-09). Desktop first, responsive checked.

- [x] A view (zoom 1x to 3x, pan) over the whole table: pieces, light, glints, pictures. Light still runs to the table's edge, so off-screen pieces keep their light.
- [x] Scroll over bare table zooms at the pointer (over a piece it still resizes it). Pinch on bare table zooms and pans.
- [x] Drag bare table to pan when zoomed; right or middle drag pans from anywhere.
- [x] Double-click or double-tap bare table, key 0, the zoom chip, or Reset returns to 1x. + and - zoom with no piece picked.
- [x] Zoom chip ("2.0x" with a reset arrow) shows under the top bar only while zoomed.
- [x] New pieces drop into the light you see while zoomed.
- [x] Checks: 1280, 375 x 812 pinch; tests/bar-v2.html 98 pass; carry, grip, sensor pictures and Spectroscope still pass.
