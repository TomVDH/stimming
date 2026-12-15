---
# stimming-vz2h
title: 'Shared bar: an action can sit after the main slider'
status: completed
type: task
priority: normal
created_at: 2026-12-14T09:40:25Z
updated_at: 2026-12-14T09:51:03Z
---

Bar order rule (docs/plans/bar-v3.md, Order): Shuffle sits last, just left of the //. The bar renders actions before the slider, so Sonar (stimming-fa0k) cannot follow it. Add an opt-in action flag in shared/signal.ts. Tom: "Yes, add it".

- [x] Opt-in flag in shared/signal.ts, documented
- [x] Sonar uses it
- [x] Bar checked in the pane

## Summary of Changes
ActionSpec gets afterSlider. The bar renders those actions in their own group after the slider. Sonar sets it on Ping and Shuffle. Noted in docs/plans/bar-v3.md (Order row).
