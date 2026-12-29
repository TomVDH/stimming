---
# stimming-5fpn
title: 'Flare stack: the pilot flame and the blast flare through the shared lens'
status: completed
type: task
priority: normal
tags:
    - toy:flarestack
created_at: 2026-12-23T06:36:16Z
updated_at: 2026-12-23T07:06:04Z
parent: stimming-k9ua
---

One visual change at a time. Tom judges each.

- [x] Pilot flame through the shared lens
- [x] Tom looks at the pilot flame (yes, 2026-12-23)
- [x] Blast through the shared lens
- [x] Tom looks at the blast (2026-12-23: "the blast should be a big anamorphic one akin to rail gun and the fireworks toy")
- [x] Blast in Blue scope, on the anamorphic lens; the pilot's ghosts follow the lens
- [x] Tom looks at the anamorphic blast (2026-12-23: "Blast is right")
- [x] The blast's wide glow moves to the shared lens as its Frame wash part, with the same look
- [x] Delete `flarestack/src/post/flare.ts`

## Summary of Changes

Both flares come from the shared lens: the pilot flame in Subtle scope, the blast in Blue scope on the anamorphic lens.
The lens has a new part, Frame wash (`wash`): a wide glow that lifts the whole frame, for named lights only, on both backends.
The blast uses it at 2.33, which equals its old glow. The toy's own flare file is gone.
The glow now draws after the toy's grain, as the other flares do.
