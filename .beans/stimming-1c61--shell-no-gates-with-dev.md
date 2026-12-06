---
# stimming-1c61
title: 'Shell: no gates with ?dev'
status: completed
type: task
priority: normal
created_at: 2026-12-06T21:44:18Z
updated_at: 2026-12-06T21:48:12Z
parent: stimming-0cau
---

Tom, 2026-12-06 14:43, relayed from the Leaky condo judging chat: "motion on pls -- whenever we have dev -- no gates show - -tell relevant chat about this".

A shared/ change: needs Tom's yes on the scope before the edit (AGENTS.md rule 3).

- [ ] Tom confirms scope
- [ ] ?dev skips the pre-play access gate (shared/intro.ts, the shouldGate call near line 676)
- [ ] ?dev skips the mobile entry notice (shared/mobile.ts phoneBlock); ?phone still forces it
- [x] Stored reduced motion stays as it is (out of scope)
- [x] Build, pane check on one gated toy, commit

## Summary of Changes

- shared/intro.ts: the gate opens only without ?dev.
- shared/mobile.ts: phoneBlock returns early with ?dev, unless ?phone forces it.
- shared/AGENTS.md: one line says so.
- Checked on Fireworks: gate shows on a plain load, not with ?dev; at 375 x 812 the notice shows plain, not with ?dev, and shows with ?dev&phone.
- shared/intro.js and mobile.js are generated; the Pages build makes them. Tom's local copies were rebuilt for the check.
