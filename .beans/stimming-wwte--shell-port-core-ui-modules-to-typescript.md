---
# stimming-wwte
title: 'Shell: port core UI modules to TypeScript'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-01T19:03:43Z
updated_at: 2026-12-01T19:11:08Z
---

Approved five-file shell port. Tom explicitly waived code review and requested push/merge. No code-review pass performed.

- [x] Port stim, signal-core, signal, signal-tray and intro to strict TypeScript.
- [x] Preserve JavaScript URLs, lazy imports and shared state identity.
- [x] Type public settings and tray contracts without explicit any.
- [x] Build and focused runtime/API tests.
- [x] Strict shell/menu and all 16 toy consumers pass; no toy edits.
- [x] Update source/build documentation and close approved menu beans.
- [ ] Frame check in the in-app pane.

## Summary of Changes
Five runtime TypeScript modules and one type-only boundary replace handwritten shell JavaScript. Generated outputs stay ignored. Thirteen focused runtime tests pass, including settings persistence, hold/release behavior, keyboard controls and menu startup. API fixtures check setting value types and buildSteps overloads. Existing shared/wayback.js:40 type error remains. DOM assertions describe shell-created nodes; explicit boundaries type the existing wayBack beat and lazy Tone module. No new library, CSS or toy changes. No browser available, so rendered validation remains open.

NEXT: Verify Pop field and Beer pour through the existing local server.
