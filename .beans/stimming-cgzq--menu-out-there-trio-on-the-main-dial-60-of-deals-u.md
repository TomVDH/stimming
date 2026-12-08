---
# stimming-cgzq
title: 'Menu: Out there trio on the main dial, 60% of deals until 2026-12-21'
status: completed
type: task
priority: normal
created_at: 2026-12-07T09:44:57Z
updated_at: 2026-12-07T10:07:58Z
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
- [x] Tom said merge (2026-12-07); the live look waits on stills
- [x] PR reviewed and merged (PR #135, 690e0034)

After 2026-12-21 the code is dormant; a follow-up removes it.

## Notes

- 9ef7ac27 went to main with no PR: the worktree branch tracked `main`, and `commit.sh` pushes to the upstream. `/code-review` ran on it after; the fixes are PR #135.
- Open for Tom: Planetarium and Deep Field have no CRT stills; their alpha stage gives them the rare glow in each trio deal; the CRT standby guard for a missing still.

- Review fixes 2 (Tom: 'Apply these 7 code-review findings'): no rare glow on trio members in a trio deal, and the real rare draw stays; still setups for Planetarium and Deep Field in `tools/capture.mjs`, so Tom can run `tools/stills.mjs planetarium deepfield`.

## Summary of Changes

- Until 2026-12-21, 60% of main-dial deals hold Star Chart, Planetarium and Deep Field at random slots (`spaceTrioDue()` in `shared/menu/controls.ts`).
- Trio members show no rare glow in a trio deal; a real rare can still be drawn.
- The CRT shows standby grain for a toy with no still, and asks for that still once (Tom kept it: 'merge').
- Still setups for Planetarium and Deep Field in `tools/capture.mjs`; Tom runs `tools/stills.mjs planetarium deepfield`.
- Follow-up after 2026-12-21: remove the dormant trio code.
