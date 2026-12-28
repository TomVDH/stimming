---
# stimming-ce24
title: 'Diorama kit: harbour water with a mirror'
status: completed
type: feature
priority: normal
created_at: 2026-12-28T01:01:29Z
updated_at: 2026-12-28T09:30:36Z
parent: stimming-1j4f
---

Stage 2 of Vancouver Waterfront (`stimming-yjbi`). Not started: it waits for the end of the planning and for the grey block.

Tom, 2026-12-27, on harbour water with a true mirror in the shared diorama kit: "Yes, add it". The yes covers the surface and its mirror, not the ferry's wake.

- [x] Tell the Shader bench session and the owner of `shared/diorama/` before the first edit
- [x] The surface: one level sheet of water in `shared/diorama/`, from the functions of `shared/water.js`. No copy of them
- [x] Its waves follow `shared/system-seastate.ts`; rain lays its rings
- [x] The mirror at the water's height, in all weather: a second `makePuddle()` at that height, so `puddle.ts` needed no change
- [x] The other places look the same before and after: no line of theirs or of a shared file that they load changed
- [x] The frame time on the grey block, with and without the mirror
- [x] Too slow? No: about 4 ms for a frame that draws it, on a busy Mac at Medium. Low goes without
- [x] A front with its knobs, a Shader bench card with its wiring, a row in `shared/AGENTS.md`, and a Dev group in the toy
- [x] Tom looks

In rain a place with this water has two mirrors: the water's, and that of its streets.
Tom, 2026-12-27, on the grey block and on this step: "Good, build the water".

## Summary of Changes

The harbour is the kit's Block water, with a mirror. Tom: 'Good, build the ferry'.
