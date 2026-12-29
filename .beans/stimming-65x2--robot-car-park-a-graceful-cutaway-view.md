---
# stimming-65x2
title: 'Robot car park: a graceful cutaway view'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T11:43:25Z
updated_at: 2026-12-23T20:11:31Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "pls have graceful cutaway view"

- [x] A smooth cut opens the rows in front of the chosen car and closes behind it

## Summary of Changes

`carpark/src/scene/cut.ts`: the cars and pallets on the sight line to the chosen car fade in 0.9 s and come back behind it. The steel frame stays. Dev rows: fade, opening width, opening height.
