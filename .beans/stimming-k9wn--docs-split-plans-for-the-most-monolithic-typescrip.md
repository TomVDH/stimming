---
# stimming-k9wn
title: 'Docs: split plans for the most monolithic TypeScript toys'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T07:58:37Z
updated_at: 2026-12-09T10:09:50Z
parent: stimming-3s8z
---

Tom (2026-12-07): "produce modularization plans for our absolute most monolithic toys -- define clearly how these need to be modualrized tha even kimi could do it".

Toys (largest single main.ts first): frietkot 3835, broodsnijder 3463 (main.ts of 10 files), fireworks 3395, scope 2956, glass 2855, soap 2822.

- [x] tools/splitmap.mjs: the top-level inventory of a main.ts, what each part reads and writes, and its phase (committed, see handoff)
- [x] tools/splitcmp.mjs: proof that a split moved code word for word; test it on a trial split (committed, trial results in handoff)
- [x] docs/guides/split-toy.md: the recipe, step by step
- [x] docs/plans/<id>-split.md for each toy: target files and the exact names each file takes (2026-12-09: file map and why added to all six)
- [x] Links: guides README, typescript.md Modules, ts-shared-fx.md (2026-12-09)
- [x] Commit and push (2026-12-09 links and checklist reconciliation)

## Handoff (2026-12-07, Claude, out of usage)

Tools (committed, `tools/`):
- `splitmap.mjs <id> [--json] [--src <dir>]`: phase per top-level part of `main.ts`.
- `splitmove.mjs <id> <file.ts> <names>` | `--state <lets>` | `--plan <json>`: moves parts, rewrites imports, adds exports.
- `splitplan.mjs <id> [--src <dir>] [--keep] [--dry]`: runs the whole split from the ```split table in `docs/plans/<id>-split.md`. Step 1 phase-1 parts, step 2 lets that modules write go on `state.ts`, step 3 the rest. Runs splitcmp and tsc after each step; on failure it restores `<id>/src` from git (needs a clean `<id>/src`).
- `splitcmp.mjs <id> [--src <dir>]`: proves the split moved code word for word (TS transpile, declarations as multisets, run-time order, load order).
- `splitlib.mjs`: load-order check (simulates ES module order; a module reads another at load only if that one runs first).

Design: only `main.ts` runs code at load. Modules may import run-time consts from `main.ts` (read only inside functions). Lets that modules write go on the state object. Values that one file reads at load from another go to the leaf `values.ts`.

Trial results (scratch copies, not the toys):
| Toy | Result |
|---|---|
| soap, glass, scope, frietkot | All three steps clean, tsc 0 errors |
| fireworks | tsc after step 1: main.ts:716/718 `number` to `never` (an evolving `[]` array type lost in a move). Needs a type on that array first |
| broodsnijder | tsc after step 3: `scene/three.ts:106` assigns imports bankA, bankB, pusher, lever, knobHit (a destructuring write that splitmap misses; add those lets to state) |

Open:
- [ ] Fix the broodsnijder trial failure; the fireworks failure is fixed by stimming-t46p
- [ ] Trial with `--src` needs a tsconfig next to the copy and `shared`/`node_modules` symlinks next to its parent (see a trial setup in the transcript)
- [ ] Write `docs/guides/split-toy.md` (Kimi steps: clean src, run splitplan, npm run build, report; Claude does the frame check and commit)
- [x] Flesh out the six plan docs (tables exist; add the file map and why) (2026-12-09)
- [ ] Links: guides README, `typescript.md` Modules, `ts-shared-fx.md`
- [ ] Then real splits, one toy per bean, Tom's yes first

## Report\n\nCreated `docs/guides/split-toy.md` at 101 lines. It covers the split rules, table rows, one-toy steps, tool failures and scratch trials. `git diff --check` passes. No build ran for this documentation-only change. Other checklist items stay open.


## Progress 2026-12-09

Unblocked by stimming-t46p. Reconciled the tool checklist with the committed handoff, added the three guide links, and recorded the fireworks trial fix. Open: flesh the six plan docs, fix the broodsnijder state-lets trial, then real splits one toy per bean with Tom's yes.


## Progress 2026-12-09b

Added a Status line, a file map and a why section to all six split plans. Recorded the broodsnijder destructuring-write trial note: bankA, bankB, pusher, lever and knobHit belong on state. Open: the broodsnijder trial fix, then real splits one toy per bean with Tom's yes.

## Progress 2026-12-23: the six splits

Split frietkot, soap, scope, glass, fireworks and broodsnijder. One draft PR, one commit per toy.

Tool fixes:
- `splitmap.mjs`: a destructuring write now counts as a write (broodsnijder).
- `splitmap.mjs`: only values that cannot depend on run order move. Computed values stay in `main.ts`.
- `splitcmp.mjs`: a let with no value matches `undefined` on the state object (glass).

Why the second fix: the first run moved computed values ahead of the statements that feed them. `splitcmp` and `tsc` both passed it. Scope lost codewords, Frietkot lost its late windows, Fireworks would have lost the island moon.

`main.ts` stays large where most of it is scene building (frietkot, fireworks).

- [ ] Tom's look: the six toys in the in-app pane
- [ ] WebGL and sound on a real GPU (cloud checks used a software renderer)
