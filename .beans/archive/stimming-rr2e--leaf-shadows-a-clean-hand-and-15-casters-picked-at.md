---
# stimming-rr2e
title: 'Leaf shadows: a clean hand, and 15 casters picked at random on load'
status: completed
type: task
priority: normal
tags:
    - toy:leafshadows
created_at: 2026-12-07T00:34:59Z
updated_at: 2026-12-14T20:07:54Z
---


Tom, 2026-12-06: 'can we clean up the hand -- and have a couple of different objects or arms or limbs that can spawn -- upon reload -- randomly chosen -- at least 15'

- [x] The hand: tapered palm, thumb and heel pads, jointed tapered fingers on a fan, narrow wrist, widening forearm
- [x] Tom looks at the hand ('Build the list')
- [x] 15 or more casters (objects, arms, limbs); one picked at random on each load

## Summary of Changes

leafshadows/casters.js holds 16 casters as GLSL distance functions; the wall pass compiles only the picked one. main.js picks one at random on load, never the last twice; ?caster=<id> picks one. Glass and butterfly wings let light through; the wine casts red. Each caster checked in the pane.
