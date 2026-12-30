---
# stimming-5ojy
title: 'Sonder: Rain on glass drops on the tower windows, close views only'
status: completed
type: task
tags:
    - toy:sonder
created_at: 2026-12-18T08:16:12Z
updated_at: 2026-12-18T08:16:12Z
parent: stimming-msj1
---

Trial of the shared Simulated wet pane (shared/wetglass-sim) in Sonder. Tom: 'put it on the apartment glass'; 'ONLY appear when we're zoomed in close'. Tom said yes to the rooms.js change.

- [x] ?pane=sim: the pane runs on a ramp into a 512 tile; rooms.js reads bend and light per window (tWet, uWet in glassU)
- [x] Each window reads its own part of the tile
- [x] Fades in under 2 cm a pixel; the pane does not run when the view is wide
- [x] ?pane=lens: the same pane as a camera filter
- [x] Wet window rows in Dev
- [x] Wind from weather(): faces turned from the wind stay drier; runs slant with the wind along each face (Wind slant row)

## Summary of Changes
rooms.js gains ROOM_WET (rmWetAt) and the tWet/uWet uniforms, off by default (shader key rooms-near-66, rooms-lite-2). sonder/wetpane.js holds wetTile and the lens pass.
