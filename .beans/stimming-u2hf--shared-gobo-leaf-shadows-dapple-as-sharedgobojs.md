---
# stimming-u2hf
title: 'Shared gobo: Leaf shadows'' dapple as shared/gobo.js'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T00:09:33Z
updated_at: 2026-12-07T00:12:51Z
parent: stimming-3s8z
---

Tom, 2026-12-06: "the shading in the shadow leaves toy is beautiful -- and may be reused as gobos -- can we extract and produce modularization ASAP with extreme high quality detail". This is Tom's yes for the shared/ edit.

The module takes Leaf shadows' light mask: the tree of leaves and sticks in layers, the wind springs, the leaf pass, and the sun-disc blur. The toy keeps its wall, its hand, its sound and its final pass.

- [x] Pixel baseline: three fixed frames of the toy, hashed (rest, wind, hand)
- [x] shared/gobo.js: light, tree, wind, renderer, GLSL sample
- [x] Leaf shadows uses it; the same three hashes
- [x] Docs: shared/AGENTS.md, docs/toys/leafshadows.md
- [ ] FX lab card (ask Tom first)

## Proof

- Three fixed frames (rest, wind, hand) at 1346 x 1494: hashes bcf00d30, a7bcbd58, 33181ead before and after.
- The wind: 600 frames with gusts, sleep and reduced motion match the old loop bit for bit (Node, against HEAD's tree.js and stepBranches).
- tests/gobo.test.mjs: the tree's counts, the sun, the wind's determinism and settling.
