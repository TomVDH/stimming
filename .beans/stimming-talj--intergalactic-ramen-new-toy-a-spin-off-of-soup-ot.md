---
# stimming-talj
title: 'Intergalactic Ramen: new toy, a spin-off of Soup o/t Night (cauldron)'
status: in-progress
type: feature
priority: normal
tags:
    - toy:cauldron
    - toy:ramen
created_at: 2026-12-14T09:37:47Z
updated_at: 2026-12-14T20:11:13Z
---

New toy (Tom, 2026-12-14): Intergalactic Ramen, id `ramen`. A spin-off of Soup cauldron (being renamed Soup o/t Night). Reuses the cauldron's soup and ingredient systems. Lab, Slate.

Stack type: Compute (three.js 0.186.1 WebGPU, TSL), TypeScript in `ramen/src/`, like `cauldron/`.

- [x] Slate entry in toys.json
- [x] Menu icon module and emblem; Tom sees it (sent 2026-12-14; awaiting his verdict)
- [x] Blockout: one ramen bowl, 4 simple ingredients, reusing cauldron parts (soup surface, dye, ripples, bodies, things, bar, tray)
- [x] Running build in the pane at http://localhost:8000/ramen/?dev
- [ ] Commit

## Notes

- tools/build.mjs bundles only <id>/src/; imports from cauldron/src stay external and fail on the page. The reused cauldron files are copies in ramen/src/ (list in docs/toys/ramen.md).
- Ingredients: noodles, egg, mushroom (breaks into slices), moon pebble.
