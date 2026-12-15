---
# stimming-k4iq
title: 'Storm Passage sea: a second sea engine in shared/, on the FX lab Ocean card'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T07:02:50Z
updated_at: 2026-12-14T07:08:45Z
---

Tom, 2026-12-14: 'Just commence fully' (yes to a faithful port of Storm Passage's sea as a second engine; ours stays). Audit: drifting seams trace to the lull value noise; crest sprites miss because the probe ignores the rollers; Storm Passage has neither problem.

- [x] shared/stormsea.ts: WaveBand, Sea, RogueWave, polar clipmap mesh, surface and sky shaders, ported verbatim minus the vessel parts (MIT, Heldeneye)
- [x] Textures: sky.jpg and foam.jpg into shared/tex, CREDITS row
- [x] Spray: shared/stormspray.ts reads the engine's own Sea
- [x] FX lab Ocean card: Engine row (Ours / Storm Passage)
- [x] Check on screen, clean console (browser pane, both engines)
- [ ] Tom judges
- [x] Docs: shared/AGENTS.md Files row, CREDITS row
