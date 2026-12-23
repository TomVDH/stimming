---
# stimming-nudv
title: 'Output: 16 toys copy ouAces word for word'
status: todo
type: task
priority: normal
created_at: 2026-11-29T06:57:59Z
updated_at: 2026-12-08T05:06:24Z
parent: stimming-lbzd
---

Found in modlab (stimming-eard), Output tab, Own copies.

These toys define vec3 aces() with the same maths as ouAces() in shared/output.js: pool, dichroic, lava, lichtenberg, opal, vortex, bismuth, calmjar, chocolate, desirepaths, flametest, leafshadows, rainstick, rosewindow, rubens, turing. Drone keeps its own curve.
Adopting OUTPUT gives the same frame. Each toy adopts in its own chat, one at a time (docs/code-health.md).

- [ ] Tom picks the order
- [ ] One adoption per toy, same-frame check each

## Check against main (2026-12-23)

- `calmjar/` has no folder on main, so its copy is moot.
- None of the other fifteen folders named above defines its own ACES curve on main (word search in `src`, `.ts`, `.js`, `.html`). Bismuth's copy, which the earlier note kept, was not found either.
- Tom's order and the per-toy same-frame checks are still open. Nothing adopted in this pass.
