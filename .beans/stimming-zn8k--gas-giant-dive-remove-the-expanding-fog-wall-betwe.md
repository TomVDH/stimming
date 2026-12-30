---
# stimming-zn8k
title: 'Gas giant dive: remove the expanding fog wall between Nave and cyclone'
status: completed
type: bug
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T21:23:04Z
updated_at: 2026-12-22T21:26:28Z
parent: stimming-xznd
---

Tom sees a wall of fog propagate outward on the transition from Nave into the vortex.

- [x] Locate the expanding edge in motion
- [x] Keep the opening, roof and gas continuous through Indigo
- [x] Check the passage on both renderers

## Summary of Changes

Reproduced a blank band sweeping over the cyclone at −244 to −255 km. The deep march keeps its full range through the opening. The roof lifts behind the downdraft before the view clears the lip. Checked moving and held views across the transition on WebGL2 and WebGPU.
