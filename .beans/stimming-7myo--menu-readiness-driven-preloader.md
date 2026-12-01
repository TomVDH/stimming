---
# stimming-7myo
title: 'Menu: readiness-driven preloader'
status: completed
type: feature
priority: normal
created_at: 2026-12-01T18:28:08Z
updated_at: 2026-12-01T19:11:08Z
---

Approved stage 1: preserve logo look, gate entry on readiness, resume restored menus. Pause for Tom before TypeScript stages.

## Checklist
- [x] Isolate menu work and record baseline checks.
- [x] Show the logo during readiness and preserve restored menus.
- [x] Finish automated checks and review the diff.
- [x] Tom approved the combined menu preview.

## Baseline
Build passes. Type check has one existing shared/wayback.js:40 Event versus MouseEvent error. No toy port edits.

NEXT: Finish stage 1 verification, then pause for Tom.

## Stage 1 result
Loader starts before icon modules. Readiness settles once; timed wave count and hidden skip are removed. Restored pages retain their hand and selection. Failure restores borrowed shelf nodes and stops menu frame tasks. Reduced motion and hidden-tab loading are handled.

Validation: eight Node startup/watchdog tests pass; build passes; full type check has only the baseline shared/wayback.js:40 error. Syntax and diff checks pass. No in-app browser tool is available; rendered verification remains open for Tom.

Review: http://localhost:8000/.worktrees/stimming-7myo/ (existing server; no second server).

Impeccable: preserved the documented rainbow tagline with a file-scoped detector exception. Doctor reports stale .impeccable/design.json; document refresh is separate follow-up work.

NEXT: Tom reviews stage 1, then menu TypeScript migration starts.

## Review amendment
Tom requests one full logo wiggle before readiness can reveal the menu. Dependencies still load concurrently. The last letter completing its first animation iteration releases the gate; reduced motion skips it, and failure releases pending work. Browser Back still restores without replay. Syntax and eight lifecycle/watchdog tests pass; type check retains only the baseline wayback.js error.

## One-wave correction
Tom saw two wiggles. Removed per-letter repeats and stopped moving the animated logo between DOM parents. One 1.2-second wave per letter, staggered 140ms; slow loads hold the resting mark. Tom authorizes proceeding to the menu TypeScript stage while the shell is inventory-only.

## Summary of Changes
Readiness-driven loading and one slower logo wave implemented. Tom approved the preview; PR #115 merged. Code review waived by Tom.
