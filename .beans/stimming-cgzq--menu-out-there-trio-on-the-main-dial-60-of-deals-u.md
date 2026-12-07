---
# stimming-cgzq
title: 'Menu: Out there trio on the main dial, 60% of deals until 2026-12-21'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T09:44:57Z
updated_at: 2026-12-07T09:52:09Z
parent: stimming-f492
---

Hard rule 3: a menu change. Tom, 2026-12-07: "have star chart , deep field and planetary appear in the same roll 60% of the time for the next two weeks on main dial".
Worktree and PR, with `/code-review` before merge (`shared/AGENTS.md`).

- [x] `shared/menu/controls.ts`: the trio ids, the end day (2026-12-21, local), the chance 0.6, `spaceTrioDue()`
- [x] `shared/menu/dial.ts`: a due deal holds all three at random slots; Planetarium deals from the Lab tile
- [x] CRT: a missing still drops to standby grain, not the last picture
- [x] Tests in `tests/menu-controls.test.mjs`
- [x] `docs/menu.md` names the trio and its end day
- [x] Build, check and tests pass (794 of 796; `query-flags` and `starchart-portraits` fail on main too)
- [ ] Tom looks at a trio deal
- [ ] PR reviewed and merged

After 2026-12-21 the code is dormant; a follow-up removes it.

## Notes

- 9ef7ac27 went to main with no PR: the worktree branch tracked `main`, and `commit.sh` pushes to the upstream. `/code-review` ran on it after; the fixes are PR #135.
- Open for Tom: Planetarium and Deep Field have no CRT stills; their alpha stage gives them the rare glow in each trio deal; the CRT standby guard for a missing still.

- Review fixes 2 (Tom: 'Apply these 7 code-review findings'): no rare glow on trio members in a trio deal, and the real rare draw stays; still setups for Planetarium and Deep Field in `tools/capture.mjs`, so Tom can run `tools/stills.mjs planetarium deepfield`.
