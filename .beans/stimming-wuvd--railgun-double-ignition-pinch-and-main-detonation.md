---
# stimming-wuvd
title: 'Railgun: double ignition, pinch and main detonation'
status: completed
type: task
priority: normal
tags:
    - toy:railgun
created_at: 2026-12-20T10:33:54Z
updated_at: 2026-12-20T11:04:55Z
parent: stimming-5djl
---

- [ ] Stage two quick local pulses and a collapse before expansion.
- [x] Check frame pacing, reduced motion, blast sync and reset.

Compared frames at -270, -200, -130, -30 and +90 ms. Confirmed reduced motion skips pulses, reset clears the shot, strict types and 27 tests pass. NEXT: Tom reviews the timing in the local preview.

Tom requested slower blue-white ignition, a frame-filling flash and a bigger main explosion. Replaced the 320 ms timing with a one-second sequence. Checked the blue strike, pinch, white fill and fireball through +5 s with marched storms. Reduced-motion shot and reset, type check, syntax and 27 tests passed. Awaiting local review.

Replaced the expanding flash card with shared flStreak and flVeil in the grade. Verified outward travel, feathered fill, impact recovery and reset in WebGL. Strict types and all 27 tests passed. NEXT: Tom reviews the anamorphic timing.

Matched the projectile material and white-core mix. Shortened the attacks to 45 and 55 ms and expanded the taper with a common decay to prevent detached bands. Verified five frames in the pane, no console errors, 27 tests and strict types passed.

## Summary of Changes
Projectile-coloured double ignition leads into the larger fireball. Reviewed in the pane. NEXT: Record the Railgun review in the handoff.
