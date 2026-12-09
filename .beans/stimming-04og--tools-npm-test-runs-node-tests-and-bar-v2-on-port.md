---
# stimming-04og
title: 'Tools: npm test runs node tests and Bar v3 checks on port 8000'
status: in-progress
type: task
priority: normal
created_at: 2026-11-17T05:22:22Z
updated_at: 2026-12-09T00:49:54Z
parent: stimming-51dy
blocked_by:
    - stimming-2e6m
    - stimming-56vl
---

Interview 29: node --test tests/*.test.mjs, then tests/run.sh on 8000 (today 8001).

Update (2026-12-03, stimming-9x7u): tests/bar-v2.html was removed with Bar v2.


## Progress (2026-12-09)

`package.json` now has `npm test`: `node --test tests/*.test.mjs`. No dependency or lockfile change. `docs/standards/process.md` names the command.

The full suite runs 843 tests: 841 pass. Two failures are split into `stimming-2e6m` (locked-moon test signs) and `stimming-56vl` (Star Chart portrait test import chain). Neither is hidden or excluded.

The old `tests/run.sh` and Bar v2 browser harness are deleted. No browser runner was recreated. Tom still needs to choose whether `04og` ends at Node tests or a new approved browser harness is wanted; browser QA remains in the port 8000 pane meanwhile.
