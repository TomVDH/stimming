---
# stimming-5cxu
title: 'FX lab Ocean: undo surface-wide foam texture; spray fades as Storm Passage'
status: completed
type: task
created_at: 2026-12-13T23:54:29Z
updated_at: 2026-12-13T23:54:29Z
---

Tom, 2026-12-13: 'undo that latest change, it looks fucking waful -- have the SAME fucking sprite logic as the storm demo'.

- [x] Revert 7e6e54d24 in ocean-surface.ts (tiled, ribbed foam across the sea)
- [x] Compare splash.ts and seasplash.ts with the demo's spray.ts and spindrift shaders
- [x] Plume and drop fades as the demo: in from 1.25 m, out by 145 m (five times for big plumes)
- [x] Check in Edge; commit

## Summary of Changes

The surface foam is back to the state after 70cb6326a. The spray sprites already used the demo's emission, flight, swell, spray mask and blend; the one logic change was our 4 to 18 m near fade, now the demo's. Lighting stays ours: the demo lights its spray for a night storm.
