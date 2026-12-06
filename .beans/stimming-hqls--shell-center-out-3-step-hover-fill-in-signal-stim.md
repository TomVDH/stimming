---
# stimming-hqls
title: 'Shell: center-out 3-step hover fill in Signal Stim'
status: completed
type: feature
priority: normal
created_at: 2026-12-02T05:40:58Z
updated_at: 2026-12-05T20:15:00Z
---

Adopt Tom's de-facto center-out white hover fill across Signal Stim: 3 stepped frames at 30 fps, 0.1s steps(3, end).

- [x] Update bar, sheet, way-back, main-icon diamond, and tray hover styles
- [x] Update DESIGN.md and docs/plans/bar-v3.md
- [x] Add ?hoverentry probe for the bar-entry beat on word-button hover
- [x] Align menu and footer button hover with Signal Stim
- [x] Keep edge-in diamond hover on main controls after //
- [x] Run required build, type check, and shell tests
- [ ] In-app browser hover check with Tom

## Summary of Changes

Closed in the 2026-12-05 bean audit: the work is on main (merge 7d76dec). Any open live check moved to stimming-yg2v.
