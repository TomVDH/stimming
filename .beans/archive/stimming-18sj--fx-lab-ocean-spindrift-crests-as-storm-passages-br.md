---
# stimming-18sj
title: 'FX lab Ocean: Spindrift crests as Storm Passage''s breakers'
status: completed
type: task
created_at: 2026-12-13T20:16:58Z
updated_at: 2026-12-13T20:16:58Z
---

Tom, 2026-12-13: 'can we just use the same crest implementation we have in that astra demo we pulled from'.

- [x] seascape.ts: crest cells, the FFT sea round the eye (height, shift, foam memory) read back each frame, 128 x 128 over 320 m; heights for the spray add the FFT
- [x] seasplash.ts: crests() is Storm Passage's breakers(): 8200 tries a second within 7 to 114 m, white >= 0.35 on the upper wave, shifted to the displaced point, a peak test along the crest, its plume and drop numbers; gale spindrift reads the same cells
- [x] Check in Edge; commit

## Summary of Changes

Spindrift crests now follow Storm Passage's breakers on our GPU FFT. Without float render targets the crests throw no spray.
