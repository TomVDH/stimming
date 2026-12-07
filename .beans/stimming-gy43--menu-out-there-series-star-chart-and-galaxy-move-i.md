---
# stimming-gy43
title: 'Menu: Out there series; Star Chart and Galaxy move in'
status: completed
type: task
priority: normal
created_at: 2026-12-06T21:53:50Z
updated_at: 2026-12-07T08:01:52Z
parent: stimming-f492
---

Hard rule 3: a menu change. Tom said yes on 2026-12-06 (`stimming-l34l`).
Worktree and PR, with `/code-review` before merge (`shared/AGENTS.md`).

- [x] `series.json`: key `outthere`, name, Dutch name, kind, icon, colour
- [x] `toys.json`: `starchart` and `galaxy` to `outthere`
- [x] `shared/series/shots.js`: the Out there shot
- [x] Tom looks at the shot and the hue (Tom, 2026-12-06: "dish is great")
- [x] Docs that list or count the series
- [x] Build, check and tests pass (477 of 478; `query-flags` fails on main too: `%20` in the path)
- [x] PR reviewed and merged (PR #134, merge 12dbf190; review by `stimming-ztl7`)

## Notes

- Three shots drafted: Dish, Dome, Helmet. Tom picked Dish. Dome and Helmet stay in `SHOTS` as alternates, as other series keep theirs.
- `docs/toys/starchart.md` line 5 names Vistas. Another session has edits in that file on main, so the fix goes in after the merge, as a hunk through `tools/commit.sh`.

- Galaxy returns to After dark (Tom, 2026-12-06), in `stimming-ztl7`, on this branch.
- Members on merge: Star Chart, Planetarium and Deep Field (Tom: "Yes, add and merge"). `4256f14c` put Galaxy back in by mistake; the next commit undoes it.

## Summary of Changes

- `series.json`: Out there (`outthere`, Daarbuiten), the twelfth series, with the Dish shot and `oklch(0.8 0.11 272)`.
- `shared/series/shots.js`: the Dish, Dome and Helmet shots; Tom picked Dish.
- `toys.json`: Star Chart, Planetarium and Deep Field join Out there. Galaxy stays in After dark (Tom, in `stimming-ztl7`).
- Docs that count or name the series: `PRODUCT.md`, `DESIGN.md`, the Star Chart plan, the toy docs.
- `stimming-ztl7` stacked on this branch: the Out there tab in All Toys and the series mark on the Dial readout.
- After the merge, the main checkout could not push: a stray revert of `stimming-1nhe` sat uncommitted in `dial.ts`. Tom said to drop it; main pushed at 9ecba1b8.
- The menu did not boot on the static server on port 8000 (connection resets under load), so the live look waits for Tom. The served `toys.json` and `series.json` are correct; tests 790 of 792 (two fail on main too).
