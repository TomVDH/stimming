---
# stimming-im51
title: 'Design: end the B612 heading trial as a yes'
status: completed
type: task
priority: normal
created_at: 2026-11-17T05:22:22Z
updated_at: 2026-12-09T00:42:29Z
parent: stimming-51dy
---

Interview 45: DESIGN.md says B612 headings everywhere; drop trial notes in shared/menu/clock.css, shared/stim.css, shared/menu/tube.js.


## Summary of Changes

Removed the parked Clock's last global B612 heading-trial override. Corrected DESIGN.md and docs/menu.md to the shipped Clock roles: Iosevka Term Slab for the toy name and B612 for the motto. Marked Drift finding 9 resolved.

Checks: `npm run build`; `npm run check` passed 98 projects with 0 errors; stale trial and reversed-font searches clean; `git diff --check` clean. PR #138. Tom waived code review on 2026-12-09.
