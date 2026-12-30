---
# stimming-3wag
title: 'Railgun: retire Salvo and reconcile the first-wave review'
status: completed
type: task
priority: normal
tags:
    - toy:railgun
created_at: 2026-12-20T11:55:15Z
updated_at: 2026-12-20T11:59:26Z
parent: stimming-5djl
---

Remove banked firing and its QA, sound and settings paths. Verify single shots and reconcile the review.

## Summary of Changes
Removed the Shot picker, banked charge, extra launches, crater and hunt paths, recoil and audio branches, plus their dedicated probes and tests. Existing firemode storage is ignored. Reconciled stimming-5djl. Verified early release, vent, full release with a saved Salvo choice, asteroid shatter, ship kill, casing, reset and live frames. Strict types, bundle syntax, whitespace and 16 remaining Node tests passed. NEXT: Claude takes the renderer handoff.
