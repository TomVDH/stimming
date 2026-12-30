---
# stimming-9r5y
title: 'Planetarium: Lens and Card backdrop stand under Picture in Settings, as Star Chart''s'
status: in-progress
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-27T07:48:27Z
updated_at: 2026-12-27T07:58:58Z
parent: stimming-f492
---

Part B of the space band plan (Tom, 2026-12-27), difference 4 of docs/reference/catalog-ui.md, Planetarium's share. Star Chart is the reference: Card backdrop stands in Settings under Picture; Card style under Dev, group Card.

- [x] planetarium/src/ui/bar.ts: group Picture on Lens and Card backdrop
- [x] Type check; a look in the pane
- [x] docs/reference/catalog-ui.md and docs/toys/planetarium.md say so
- [ ] Tom's look

Deep Field's share (Card style to Dev, Card backdrop to Picture) waits: another session has deepfield/src/ui/bar.ts open.

## Checked

Planetarium's tsconfig passes. In the pane, Settings shows the Picture heading with Lens and Card backdrop under it; no console errors. No stored key changed.

## Deep Field's share (Tom, 2026-12-27: 'Deep Field's share')

- [x] deepfield/src/ui/bar.ts: Card style under Dev, group Card; Card backdrop under Picture
- [x] Deep Field's tsconfig passes; in the pane Settings shows Picture with Card backdrop, and the Dev sheet holds Card style; no console errors
- [x] docs/toys/deepfield.md and docs/reference/catalog-ui.md say so
- [ ] Tom's look
