---
# stimming-7ea5
title: 'Transit hub: step 3, silhouette people on their routes'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-23T20:43:36Z
updated_at: 2026-12-23T20:53:23Z
parent: stimming-vr8w
---

Tom, 2026-12-23: "add our placeholder / silhouette people that we have made for other toys".

- [x] The shared flat figures (`shared/figures.ts`), used as they are
- [x] Routes over all floors, escalators included (pure, tested)
- [x] People wait, board and get off
- [x] Checked in the pane from all sides
- [x] Tests, plan, toy doc
- [x] Tom's look (2026-12-23: "People are good")

## Summary of Changes

Up to 640 shared silhouettes (`shared/figures.ts`) use every floor. `routes.ts` finds the ways, `crowd.ts` moves the people, `scene/people.ts` draws them. Nobody crosses a road. Pushed as 9e7fab794.
