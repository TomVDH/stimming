---
# stimming-gty9
title: 'bismuth: slow-frame step never fires'
status: todo
type: bug
priority: normal
tags:
    - toy:bismuth
created_at: 2026-11-15T07:10:41Z
updated_at: 2026-12-14T20:06:45Z
parent: stimming-3s8z
---

The `rung` ladder is read but never raised, so the slow-frame step never fires. Found by the modularization audit (docs/plans/modularize.md). Fix in this toy's own chat.
