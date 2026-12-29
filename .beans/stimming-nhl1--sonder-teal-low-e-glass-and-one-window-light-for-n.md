---
# stimming-nhl1
title: 'Sonder: teal low-e glass and one window light for near and far towers'
status: completed
type: task
tags:
    - toy:sonder
created_at: 2026-12-18T08:28:45Z
updated_at: 2026-12-18T08:28:45Z
parent: stimming-msj1
---

Tom: 'vancouver windows have a teal sheen'; 'near and far windows should match'; 'do it here'.

- [x] Far windows follow the room light dimmer (uRoomK) like the near rooms
- [x] Teal glass: light through it (uGlassT) and its mirror (uGlassR), near and far
- [x] Dev rows: Teal glass, Far window light
- [x] Measured: lit pixels near 146-162/120-137/88-101, far 163/140/112

## Summary of Changes
rooms.js: GLASS.teal and GLASS.far, uGlassT, uGlassR, uFarK; rmFarWindow takes uRoomK, the tint and the far gain. field.js tints the far towers' sheen. Sonder sets teal 0.6.
