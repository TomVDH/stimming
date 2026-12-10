---
# stimming-v7b3
title: 'FX lab: the stack audit reads volnoise.js and three-post.js'
status: completed
type: task
priority: normal
created_at: 2026-12-06T22:47:42Z
updated_at: 2026-12-06T22:47:51Z
parent: stimming-3s8z
---

The FX lab Toys tab shows no toy for Volume noise and Three post: their files are not in the FX list of tools/stackaudit.mjs.

- [x] Add volnoise.js and three-post.js to the FX list
- [x] Rerun the audit; refresh fxlab/data.json only
- [x] Check the Toys tabs in the pane
- [x] Fix the doc lines that became false

## Summary of Changes

- `tools/stackaudit.mjs`: `volnoise.js` and `three-post.js` join the `FX` list.
- `fxlab/data.json` refreshed. Volume noise lists Flare stack; Three post lists Observatory. The rest is reorder from shelf moves, plus Scramble on sky and daytime, Flare stack on flare.
- `docs/inventory-stack.json` stays at its 2026-11-30 state, as in the earlier FX lab refreshes.
- `fxlab/AGENTS.md` and `docs/inventory-stack.md`: lines fixed.
