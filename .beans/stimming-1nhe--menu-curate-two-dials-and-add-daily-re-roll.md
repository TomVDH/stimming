---
# stimming-1nhe
title: 'Menu: curate two dials and add daily re-roll'
status: completed
type: feature
priority: normal
created_at: 2026-12-02T04:42:16Z
updated_at: 2026-12-09T07:55:14Z
---

Tom approved removing All Toys from the default menu, limiting Re-roll to once per local day, and restoring both with ?godmode.

- [x] Curate at most 24 toys with meaningful context or annex content; keep simple, sciencey and early toys eligible
- [x] Hide All Toys and enforce one Re-roll per local day outside godmode
- [x] Restore All Toys and unlimited Re-roll with ?godmode
- [x] Update menu documentation and add logic tests
- [x] Build, type-check, test and verify menu views (2026-12-09: build and check pass, menu tests 18/18, default/?all/?godmode load clean; godmode restores All)

## Summary of Changes

Closed after inline QA: the three menu views load with a clean console; default hides All, ?all shows the All grid, ?godmode restores All and unlimited Re-roll. Daily-limit logic tests pass.
