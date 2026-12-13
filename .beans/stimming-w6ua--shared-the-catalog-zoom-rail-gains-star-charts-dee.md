---
# stimming-w6ua
title: 'Shared: the catalog zoom rail gains Star Chart''s deep stretch and ticks'
status: completed
type: task
priority: normal
created_at: 2026-12-13T11:15:51Z
updated_at: 2026-12-13T11:29:00Z
parent: stimming-f492
---

Tom: yes, 2026-12-13 (thread: migrate Star Chart).
Add optional `deep` and `ticks` to shared/catalog/rail.ts and their CSS to rail.css, as Star Chart's own rail has them.
Without `deep`, the rail stays as it is for Planetarium and Deep Field.

- [x] Port deep stretch and ticks into the kit rail, opt-in
- [x] Build and type check clean
- [x] Planetarium and Deep Field rails unchanged
- [x] Star Chart swaps to the kit rail (bean stimming-6ym9)

## Summary of Changes

shared/catalog/rail.ts takes optional `deep` and `ticks`; rail.css gains the deep stretch, the tick and the left shift. Without `deep` no element or class is added, so Planetarium's rail DOM is the same (checked on the dev server). Star Chart passes both.
