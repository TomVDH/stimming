---
# stimming-ffv4
title: 'Gas giant dive: rethink window frost and fracture propagation'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T06:45:22Z
updated_at: 2026-12-22T07:02:05Z
parent: stimming-xznd
---

Tom: "teh frost on the window still looks weird and we need to redo some on screen effects incl glass crack propagation etc"

The frost uses crossed noise round the seal. Each pressure step advances all open fractures in about 83 ms.

- [x] Tom picked nearly clear glass. Replace frost with a little condensation along the gasket.
- [x] Trial one advancing tip per load. Arrest it and fork under a later load.
- [x] Review in motion, at rest and in reduced motion.

## Summary of Changes

Removed the crossed ice pattern. The gasket holds a trace of moisture. Each of twelve loads runs a single split in two movements. A fork starts on a past endpoint. Tested the live first run at −70 km, the WebGPU and WebGL2 views and reduced motion at −138 km. Build, offline GPU generation and Gas Giant types passed.

Separate finding: in the local WebGL2 Film view a screen-wide grid persisted even without frost. Lively on WebGL2 and Film on WebGPU were clear.
