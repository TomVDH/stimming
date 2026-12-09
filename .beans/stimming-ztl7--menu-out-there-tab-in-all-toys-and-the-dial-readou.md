---
# stimming-ztl7
title: 'Menu: Out there tab in All Toys and the Dial readout'
status: completed
type: task
priority: normal
created_at: 2026-12-07T05:18:55Z
updated_at: 2026-12-09T00:32:11Z
parent: stimming-f492
---

Hard rule 3: a menu change. Tom, 2026-12-06: "the series will be unlocked for the space edu ones (with the out there)". Plan approved the same day.
Stacks on `feature/stimming-gy43` (PR #134): the `outthere` key lives there.

Tom's picks (2026-12-06): a live Out there tab before the dashed chip, which now says "More series soon"; members Star Chart, Planetarium, Deep Field (the sisters show with no password, and stay in Slate in the Lab); Galaxy back to After dark; the Dial readout gets the series mark as a second, separate look; renames come after.

- [x] toys.json: galaxy back to dark; planetarium to outthere
- [x] toys.json: deepfield to outthere (verified in toys.json)
- [x] Docs that name Galaxy in the band
- [x] All Toys: the Out there tab and its grid
- [x] Tom looks at the tab (Tom, 2026-12-06: "Commit the working tree changes")
- [x] Dial readout: the series mark over the title
- [x] Tom looks at the readout (Tom, 2026-12-06: "Commit the working tree changes")
- [x] docs/menu.md
- [x] Build, check and tests pass (732 of 734; `query-flags` and `starchart-portraits` fail on main too)
- [x] PR #134 reviewed and merged (MERGED 2026-12-07)

- Review fix: the series mark sits out of flow above the copy, so Play keeps one height (Tom: "Yes, fix it").


## Summary of Changes

Closed after verification: deepfield series is outthere in toys.json; PR #134 merged 2026-12-07. Tom looked at the tab and readout.
