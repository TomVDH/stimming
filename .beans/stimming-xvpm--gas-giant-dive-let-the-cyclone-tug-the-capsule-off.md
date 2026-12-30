---
# stimming-xvpm
title: 'Gas giant dive: let the cyclone tug the capsule off course'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T22:04:39Z
updated_at: 2026-12-22T22:11:33Z
parent: stimming-xznd
---

Tom: the drag to the cyclone feels too smooth and on rails. Give it physical weight and uneven pulls. Keep the low approach.

- [x] Trace the path, camera and storm anchors
- [x] Add uneven drift, banks and recovery with reduced motion support
- [x] Check approach, rim, stops and throat on both renderers

## Summary of Changes

Crosswinds displace the hull. Updrafts and downflows alter its speed. The hull banks first, then the nose follows. The seat settles after release. Checked the flight in WebGL2 and WebGPU, the 2× reversal, the 1× passage time and reduced motion.
