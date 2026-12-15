---
# stimming-8nhv
title: 'Shell: one pre-load contract (toyLoad), Star Chart as the reference toy'
status: scrapped
type: feature
priority: normal
created_at: 2026-12-15T01:44:26Z
updated_at: 2026-12-15T02:40:33Z
---

Tom, 2026-12-14: 'Yes, open it' (to: a bean for the shared pre-load contract, with Star Chart as its reference toy).

Source: docs/plans/preload-audit.md, Proposed contract (bean stimming-orbp).
A change in shared/stim.ts: worktree .worktrees/<this-id>, branch feature/<this-id>, PR, /code-review before merge. Tom's yes to the design comes before the edit.

## Open points for Tom
- [ ] The stall time (first guess: 6 s without a step)
- [ ] Builds during play: the progress cursor alone, or a nudge line for a long one
- [ ] The call's name and shape (toyLoad: step, breathe, ready, fail, extras, busy)

## Work
- [ ] Write the contract in shared/stim.ts: one ready, a stall timer, one fail path that releases the intro, uncaught errors before ready go to fail
- [ ] Tests for the pure parts (tests/*.test.mjs)
- [ ] Star Chart adopts it: first frame marked after the TSL sky and final shaders exist; a failed boot releases the intro; real load steps on TSL
- [ ] docs/standards/code.md (Toy page, Errors) and shared/AGENTS.md (Intro) state the contract
- [ ] Check in the pane at 1280, 375 x 812, 812 x 375; reduced motion; a forced boot failure
- [ ] Other toys adopt one at a time, each in its own bean, in the audit's order

## Not in scope
No change to the intro's look. No roll across all toys.

## Reasons for Scrapping

A duplicate. toyLoad() is built in shared/stim.ts under stimming-ptuz (4de591029), and Star Chart uses it under stimming-jhy7 (827ffbb1d). Tom, 2026-12-14: 'Yes, scrap it'. Its three open points as built: stall 10 s by default and 15 s on Star Chart; the progress cursor only for a build in play; the name and shape as proposed.
