---
# stimming-s7lz
title: 'Access: reliable review saves and working previews'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-02T04:13:14Z
updated_at: 2026-12-02T04:30:55Z
---

Fix and clarify review persistence; add sticky toy preview, deletion markers for settings fields, and icon/bar previews in the Feedback desk.

## Checklist

- [x] Save directly to the per-toy source record and rebuild the master on the dev server.
- [x] Add a sticky toy-preview scroll lock.
- [x] Add reversible deletion markers for controls and help rows.
- [x] Put icon and live bar previews beside the review workflow.
- [ ] Verify persistence, preview controls, responsive layouts, syntax and type checks.

## Verification

Syntax, full Node suite (405 tests), and TypeScript checks pass. Browser interaction and responsive visual checks still need Tom in the in-app browser pane.

## Persistence

`npm run dev` accepts local-only review writes. Save toy JSON writes `docs/inventory/<id>.json`, validates controls, and rebuilds `docs/inventory.json`. The endpoint passed a real write-and-collate check with a temporary record. Commit and push remain explicit.
