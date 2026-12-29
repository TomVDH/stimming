---
# stimming-umts
title: 'The Drive, segment 0: a grey test strip that proves a long street'
status: in-progress
type: task
priority: normal
created_at: 2026-12-28T01:38:41Z
updated_at: 2026-12-28T03:52:18Z
parent: stimming-swwu
---

Before any real building. A strip of about 1.1 km in plain boxes from the map, with the light, the crowd and the traffic of the segment in view.

Tom, 2026-12-27: "Yes, build it grey".

- [x] A strip of 1,168 m x 120 m from the map, 136 houses as grey boxes
- [x] The view travels along the street, with no stop and no flash
- [x] The soft light and the bounced light over the whole length: they fit, with one probe each 10 m
- [x] The shadow map follows the view by whole texels; the field casts the houses' shadows
- [x] Two trolleybuses and 76 cars drive the whole length
- [x] Time per frame, against the Commercial–Broadway block: 16 ms against 29 ms at Medium
- [x] Load size: 1.9 MB of scripts
- [ ] Tom's look

The numbers stand in `docs/toys/transit-drive.md`.

## Found

- Commercial–Broadway holds 146 MB of shapes. Five segments like it would take about 730 MB. Corrected the same day: about 230 MB for the street, and about 25 to 30 MB when packed (`stimming-swwu`).
- Grandview Park lies on the west side of the Drive.

Tom, 2026-12-27, on the flat strip: "real altimetry on the drive too pls so like hill inclines etc". That is `stimming-8d97`.
