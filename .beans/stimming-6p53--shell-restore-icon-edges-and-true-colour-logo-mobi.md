---
# stimming-6p53
title: 'Shell: restore icon edges and true-colour logo; mobile entry notice'
status: todo
type: feature
priority: normal
created_at: 2026-12-01T19:22:18Z
updated_at: 2026-12-06T07:24:54Z
parent: stimming-0cau
---

Tom requested thin black bar icon outlines, a true-colour home logo during its reveal, and a dismissible mobile construction notice. Implement sequentially, with no code review.


- [x] Restore thin bar icon edges and keep the home logo above the flash.
- [x] Correct the wayback click-event type.
- [x] Add a dismissible mobile notice for the menu and toys.
- [x] Build and type check: 19 projects, zero errors; 13 focused tests pass.
- [ ] Tom checks the visual changes.

## Summary of Changes
Thin black icon edges return without button borders. The home logo paints above its difference flash. A shared TypeScript mobile dialog replaces the disabled toy-only block, with session dismissal and a forced preview. Native modality preserves existing inert states. No new dependencies or animation loops. Visual approval remains open; no browser or code review launched.

NEXT: Tom checks the toy bar, home reveal and mobile notice in the worktree preview.

Bean audit, 2026-12-05 (Signal Stim init prompt): the mobile entry notice (shared/mobile.ts, shared/mobile.css, 7fc34285) departs from house style: a one-off wireframe doodle, a full-width white button with a diagonal arrow and a cyan hover.

- [ ] Realign the notice to Signal Stim after the kitchen sink sign-off (stimming-wr49); Tom's yes before the shared/ edit

Parked 2026-12-06, docs/plans/equalize.md
