---
# stimming-6wo5
title: 'Transit hub: rays are slow and glitch in close views'
status: in-progress
type: bug
priority: normal
created_at: 2026-12-25T06:21:34Z
updated_at: 2026-12-25T06:28:08Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "the reflections are very very slow and glitchy on rtx".

Found: the traced shadow edges cost 12 of 35 ms in a close view at 1.4 million pixels, the probes 5, the reflections 2.4. The reflections shimmer at car edges, and where a pixel's size sat near the limit for rays.

- [x] Shadow edges trace in a smaller picture too
- [x] No rays for a weak moon or a covered sun
- [x] Reflections with no speckle and no dark rims
- [x] Only the needed shaders compile at the start
- [x] Cost, tests, docs
- [ ] Tom's look

## Notes

Close view at 1.4 million pixels, forced frames: the shadow edges 12 ms before, about 3 ms now; the reflections 1 to 2 ms. In heavy rain and at night the shadow edges cost nothing. The probes still cost 3 to 6 ms.
