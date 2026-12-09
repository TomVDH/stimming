---
# stimming-2utv
title: 'Flare lens kit: light types, aperture, dispersion, anamorphic tint, screen-space ghosts, and a Lens card call'
status: in-progress
type: feature
created_at: 2026-12-09T23:31:40Z
updated_at: 2026-12-09T23:31:40Z
---

Tom, 2026-12-09: 'do both' after the lighting-options list. A new strict-TypeScript shared module shared/flarelens.ts (GLSL FLARE_LENS, after FLARE; flare.js and its 13 toys stay untouched) and a Lens call on the FX lab Flare card.

- [ ] Light types: Point, Disc, Strip, Pair (Fog Horn's red, green and white lamps), Strobe
- [ ] Aperture: blade count shapes ghosts; spikes follow the blades
- [ ] Lens: Dispersion, Coated to Uncoated
- [ ] Anamorphic cyan streak tint
- [ ] Cross-screen star (4, 6, 8 points)
- [ ] Screen-space ghosts from the bright pass (flcPseudo)
- [ ] Card: Lens call, named stops, Fog Horn values
- [x] Build, type check, tests (866 pass); docs lines
- [ ] Tom's look, then code review and PR
