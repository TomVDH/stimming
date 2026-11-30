---
# stimming-5yz1
title: 'Bar v3: refine the bar, add an About action to the annex'
status: in-progress
type: feature
priority: normal
created_at: 2026-11-29T05:13:22Z
updated_at: 2026-11-30T00:12:18Z
parent: stimming-a5rs
---

Tom, 2026-11-28: toys with full-screen scroll, drag or wheel input need an explicit way into the annex. Bar v3 gets an About action, named as the annex cue in the toy desk. Change in shared/: needs Tom's yes before the edit (AGENTS.md rule 3).

- [x] Tom's yes on the proposal
- [x] Separators: / and // (Tom 2026-11-29, replaces Diamond), pilot Pin art
- [x] Even spacing, keycaps, i for About, How to play columns, monogram hover (Tom 2026-11-29)
- [x] About action in shared/signal.js and shared/signal.css (Bookends, Tom 2026-11-29)
- [x] Pilot on one toy (Pin art)
- [x] Docs: docs/plans/bar-v3.md (About), DESIGN.md ruling
- [x] Commit and push through tools/commit.sh

## Summary of Changes

- About: the way into the annex. Bookends on pages with an annex; on the refined bar it is the i keycap.
- Refined pilot bar on Pin art (REFINED in shared/signal.js): / and // separators, even 26 px gaps, keycap main controls (i, ?, Settings, Sound), How to play in columns, a still monogram with a chevron and the logo above on hover.
- Docs: docs/plans/bar-v3.md (About, The refined bar), DESIGN.md rulings.
- Commits: 5ea37fbc, 706fd333, 8f9eb385.
- Not done: rollout of the refined bar to other toys waits for Tom.

## Rollout (Tom, 2026-11-29: "Go for all toys -- 4 by 4")

- [ ] 150 bar toys join REFINED four per commit, in shelf order; each batch checked in iframes (refined, one row, inside the stage, order, no errors)
- [ ] When all are in, REFINED goes and the refined bar is the default
