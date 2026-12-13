---
# stimming-uvdp
title: 'FX lab Ocean: the foam fluid runs without the rig legs'
status: completed
type: task
priority: normal
created_at: 2026-12-13T11:49:07Z
updated_at: 2026-12-13T11:55:37Z
---

Tom, 2026-12-13: the fluid foam on the Ocean card only runs with Rig legs on; integrate it better and more refined.

- [x] seascape.ts: a fluid layer of its own; legs only add obstacles; unused legs park off the domain
- [x] Ocean card: Foam model Analytic / Field / Fluid; Rig legs and the fluid rows show under Fluid
- [x] Docs: shared/AGENTS.md, fxlab/AGENTS.md, shared-fx.md, GLOSSARY
- [x] Check in the browser: each model, legs on and off, no console errors

## Summary of Changes

- seascape.ts: the foam fluid is its own layer (layers({ fluid })). Legs only add posts in it; unused legs park outside the square.
- ocean-surface.ts: option lace (seascape sets it). Fluid foam takes the roller foam's pattern and the square fades over 15 %. Flare Stack does not set it, so it renders as before.
- Ocean card: Foam model is Analytic, Field or Fluid. Fluid runs the field beyond its square. Rig legs and the fluid rows show under Fluid.
- Checked in headless Edge on the RTX 3070: each model, legs on and off, rows show and hide, no console errors.
