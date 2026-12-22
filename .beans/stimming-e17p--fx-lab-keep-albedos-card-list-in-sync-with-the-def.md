---
# stimming-e17p
title: 'FX lab: keep Albedo’s card list in sync with the default scenes'
status: completed
type: task
priority: normal
created_at: 2026-12-22T06:25:31Z
updated_at: 2026-12-22T06:26:21Z
parent: stimming-nbht
---

Albedo is the standard scene for many FX cards.

- [x] Verify Film, Lens, Grade, Bokeh, Clouds and Operator camera in the lab.
- [x] Include each Albedo default in the scene registry.
- [x] Check registry coverage with the scene and card tests.

## Summary of Changes

Added Film, Lens, Bokeh and Operator camera to Albedo’s list beside Clouds and Grade. The new registry test caught all four omissions before the fix. All 19 scene and FX standard tests and the scenes type check pass. All six cards loaded Albedo in the pane with no console errors.

NEXT: Tom reviews the scene in the Grade card (stimming-kkk5).
