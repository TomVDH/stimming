---
# stimming-mviq
title: 'Diorama crowd: keep queues off drop-off-only stops'
status: completed
type: bug
priority: normal
created_at: 2026-12-28T05:23:34Z
updated_at: 2026-12-28T05:28:38Z
parent: stimming-vr8w
---

Tom: Fix shared placement.
- [ ] Check other crowd users and preserve alighting.
- [x] Verify initial and refilled crowds at Commercial–Broadway.

## Summary of Changes

People at drop-off-only stops walk away instead of waiting. The new regression failed before the fix and passed after it. Only Commercial–Broadway supplies such a stop. The Broadway, Transit crowd, Brussels and Mechelen people tests and Transit type check passed.

NEXT: Push feature/stimming-mviq for review when GitHub is reachable.
