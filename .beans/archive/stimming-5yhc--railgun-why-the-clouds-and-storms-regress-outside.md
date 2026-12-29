---
# stimming-5yhc
title: 'Railgun: why the clouds and storms regress (outside review)'
status: completed
type: spike
priority: normal
tags:
    - toy:railgun
created_at: 2026-11-16T22:49:06Z
updated_at: 2026-12-14T20:10:23Z
parent: stimming-626s
---


Read-only adversarial review of the railgun clouds and storms. No code edits.

Report: `docs/plans/railgun-clouds-review.md`. Stills: `docs/qa/railgun-clouds-review/`.

- [x] Read storms.js, stormlab.html and the cloud, air and storm code in railgun/index.html
- [x] Trace the 2026-11-16 commits, reverts and overwrites
- [x] Capture stills and run bounds, step, light and placement experiments in headless Playwright
- [x] Stress-test the storm technique
- [x] Write the report: ranked root causes, a verification rig, an ownership rule, one plan
- [x] Tom approves or amends the plan (Tom, 15:58: "Approve the plan")

## Summary of Changes

Read-only review. Report: docs/plans/railgun-clouds-review.md (457dbae8, 7a625578, b08306cd). Five ranked root causes: live pushes and second-hand notes, hand-kept bounds (the storm card is the clip), many writers and stale whole-file commits, no scale table, a lab that is not the toy. Tom approved the plan on 2026-11-16 at 15:58. Step 1 (rig, checks, commit guard) continues in its own bean. Open: decision 2 (scale A or B) and decision 3 (reference photos).
