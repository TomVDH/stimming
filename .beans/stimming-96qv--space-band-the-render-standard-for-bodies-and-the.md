---
# stimming-96qv
title: 'Space band: the render standard for bodies and the UI reference (docs)'
status: in-progress
type: task
tags:
    - toy:gasgiant
created_at: 2026-12-27T07:32:12Z
updated_at: 2026-12-27T07:32:12Z
parent: stimming-f492
---

Plan approved by Tom, 2026-12-27. Part A of four: docs only, no visible change.

- [x] docs/standards/bodies.md: how a body is drawn (planets and moons first); a draft until Tom's yes
- [x] docs/reference/bodies.md: what each toy does now, per part, and each gap
- [x] docs/reference/catalog-ui.md: card, article, rail, clock, tray and bar per toy
- [x] Links from AGENTS.md, shared/AGENTS.md and the four toy docs
- [ ] Tom reads the standard before it lands

Later parts, each with its own beans: B the UI one change at a time; C shared planet modules (air stimming-mybi, globe, bands, rings, system); D Gas giant dive's orbit view on the shared parts.

## Found

Planetarium's `world/rings.ts` and `world/saturn.ts` are ports (K marks) of `gasgiant/sky.js` and `gasgiant/map.js`. The two giants have one origin and two code lines.
