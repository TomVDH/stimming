---
# stimming-j4hy
title: 'Star Chart: Optics, the bare disk and solar science filters'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-13T12:05:55Z
updated_at: 2026-12-14T20:08:06Z
parent: stimming-d3t9
---


Tom (2026-12-13): the bare TSL disk view, with no glow, inside Star Chart; the same Optics mode as Planetarium, with filters for solar science.

- [x] Optics button and tray, as Planetarium's
- [x] White light: the bare disk, no glow
- [x] H-alpha 656 nm, Ca II K 393 nm
- [x] EUV 171 and 304 (AIA), magnetogram (HMI)
- [x] Coronagraph
- [x] Frame check on both backends

## Summary of Changes

Optics bar action and tray (F) on the ?tsl path. Seven filters: white light, H-alpha, Ca II K, EUV 171, EUV 304, coronagraph, magnetogram. One TSL shader per optic, built when first shown. Checked on WebGPU and WebGL2.
