---
# stimming-2jm1
title: 'Ocean foam: no straight edges (A), then a camera-following foam sim (B)'
status: in-progress
type: feature
created_at: 2026-12-10T00:27:07Z
updated_at: 2026-12-10T00:27:07Z
---

Tom, 2026-12-10: the non-fluid foam lines clip and look bad. Diagnosis: the roller trail uses fract(), a cliff at every crest; crests are infinite straight plane waves; far away the fine pattern collapses so foam is a hard threshold on the amount; no memory.

A (own commit): continuous trail, ragged trailing edge, far-field pattern and ramp kept, band-limit thin strips by distance.
B (own commit): shared/foamfield.ts: nested squares round the camera carry foam dye (sources: the roller crests; decay, drift); the surface reads it, the analytic foam stays as the far fallback. Opt-in; Flare stack is unchanged by B.

- [x] A: trail without the cliff
- [x] A: trailing edge breaks up, far pattern kept, strips filtered by distance
- [x] A: before and after frames at weather 0.55 and 0.8
- [ ] B: foamfield.ts, surface reads it, seascape option, card rows
- [ ] B: every control changes the picture; before and after
- [ ] Tests, docs
