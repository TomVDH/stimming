---
# stimming-c3tq
title: 'Train Ride: default to the shared simulated wet pane'
status: in-progress
type: task
priority: normal
tags:
    - toy:trainride
created_at: 2026-12-21T07:49:25Z
updated_at: 2026-12-21T07:51:49Z
---

Tom approved switching Train Ride from analytic to simulated glass. Keep Border Run on its current default.

Train Ride defaults to shared simulated wet glass. ?pane=analytic keeps the comparison. Corrected the wet pane projection when the table opens. Browser confirmed uSim=1 with no pane flag in dry and wet weather and table open, no WebGL errors. Scoped TypeScript and diff checks passed.
