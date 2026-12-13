---
# stimming-5e4p
title: 'Shared: Frietkot figures as a shared module (shared/figures)'
status: draft
type: feature
created_at: 2026-12-13T20:14:39Z
updated_at: 2026-12-13T20:14:39Z
---

Tom, 2026-12-13: "perhaps the figures can be their own shared module".

Today Frietkot's figure SDF lives in frietkot/figures.js (FIG_GLSL). Train Ride and Border Run import it from there twice: station/shed.ts and station/people.ts, each with its own card material and lighting.

Proposal:
- Move FIG_GLSL to shared/figures.ts (TypeScript, per the shared FX rule) with one card material: upright cards, builds, poses, a rim and fill that read for day and night.
- Frietkot, Train Ride and Border Run import it from shared/.
- Needs Tom's yes before any shared/ edit (hard rule 3). Frietkot's own session owns frietkot/.

- [ ] Tom's yes
- [ ] shared/figures.ts with FIG_GLSL and a card material
- [ ] Frietkot, Train Ride shed and platforms adopt it
