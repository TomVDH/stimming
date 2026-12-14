---
# stimming-issx
title: 'Shared cars: a cheap traffic version for instanced traffic'
status: todo
type: feature
priority: normal
created_at: 2026-12-14T02:59:20Z
updated_at: 2026-12-14T03:01:39Z
parent: stimming-e74b
---

Tom, 2026-12-13: yes to a cheap traffic version in shared/cars.js. Train Ride is the first user; its own car bodies in world/streets.ts become calls to the module.

- [ ] shared/cars.js: trafficCarGeometry() from the sedan, hatchback and van profiles; one instanced geometry with a part attribute
- [ ] shared/cars.js: a GLSL chunk for paint, glass, trim, lamps and wheels from local position and normal
- [ ] shared/AGENTS.md Files row updated
- [ ] Train Ride (and Border Run) call it; lanes, speeds and night lights keep their code
- [ ] Tom checks on the Train Ride bench (Cars) and in the ride

Paused 2026-12-13 at Tom's stop. The first agent stopped before any code edit. Nothing to revert.
