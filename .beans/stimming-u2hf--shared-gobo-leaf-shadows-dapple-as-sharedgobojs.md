---
# stimming-u2hf
title: 'Shared gobo: Leaf shadows'' dapple as shared/gobo.js'
status: completed
type: task
priority: normal
created_at: 2026-12-07T00:09:33Z
updated_at: 2026-12-07T00:20:47Z
parent: stimming-3s8z
---

Tom, 2026-12-06: "the shading in the shadow leaves toy is beautiful -- and may be reused as gobos -- can we extract and produce modularization ASAP with extreme high quality detail". This is Tom's yes for the shared/ edit.

The module takes Leaf shadows' light mask: the tree of leaves and sticks in layers, the wind springs, the leaf pass, and the sun-disc blur. The toy keeps its wall, its hand, its sound and its final pass.

- [x] Pixel baseline: three fixed frames of the toy, hashed (rest, wind, hand)
- [x] shared/gobo.js: light, tree, wind, renderer, GLSL sample
- [x] Leaf shadows uses it; the same three hashes
- [x] Docs: shared/AGENTS.md, docs/toys/leafshadows.md
- [x] FX lab card (Tom, 2026-12-06: "Build the card")

## Proof

- Three fixed frames (rest, wind, hand) at 1346 x 1494: hashes bcf00d30, a7bcbd58, 33181ead before and after.
- The wind: 600 frames with gusts, sleep and reduced motion match the old loop bit for bit (Node, against HEAD's tree.js and stepBranches).
- tests/gobo.test.mjs: the tree's counts, the sun, the wind's determinism and settling.

## Summary of Changes

shared/gobo.js holds Leaf shadows' dapple: goboSun, growLeaves, goboWind, goboRenderer and GOBO. Leaf shadows runs on it with pixel-identical frames. FX lab has a Gobo card (Light group): a plaster wall lit through the gobo, or the bare mask, with Breeze, Sun around, Sun height, Wall width and Blur taps. render() takes a per-frame sun for the card.

## Shadow first (Tom, 2026-12-06)

"the gobo is primarily about the shadowing". The module gains four shadow controls, each 1 at Leaf shadows' value: cover, soft, depth, size. The card opens on Shadow, with knobs grouped Shadow, Sun, Wind, View. Leaf shadows' three hashes stay the same.
