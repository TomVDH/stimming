---
# stimming-o9nf
title: 'Planetarium: the probe filter''s way from First light back to the player''s view'
status: scrapped
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:36:15Z
updated_at: 2026-12-14T20:07:51Z
parent: stimming-aenj
---


Tom, 2026-12-07: 'make a bean on how the current probe filter / entry to default / ready goes -- this will have to be addressed later'.

How it runs today (planetarium/src/view/firstlight.ts, main.ts):
1. Boot: first.prime(world) puts the probe camera, band and pose on before the first frame; the eye sits at Z_MAX with the 0.2 degree lens (posed worlds).
2. 400 ms after the page intro, rig.glideIn(ms, landOf(world)) and first.start(world, ms): a 10 s glide (posed worlds) to the whole disc; the probe draws at its own frame rate (Voyager 18 fps).
3. The glide lands: the card plays (stimming-q4ia). The picture holds 1.5 s (HOLD_MS); reduced motion holds 3 s with no glide.
4. dissolve(): the probe and band fade out over 4 s posed (2.5 s otherwise) at the same pose.
5. end(true): lens back to 0, fade 1, then o.restore() = H.post(), which puts the player's own camera and filter back from the Dev rows.
6. turnBack(): over 8 s the eye turns from the pose to the full view's eye, the roll to level, the lens opens from 0.2 degree to the player's; a locked moon turns back to its lock. A drag frees the eye.
7. World switch: a 0.4 s dip to black, the camera and filter off (filtersOff), the eye back far out, then 2 to 6 again; the canvas comes back over 1.1 s.

Known rough edges to address:
- Any Dev slider change calls H.post(), which cancels First light mid-way (first.cancel resets pose and lens).
- First light reads stored Dev edits (probeOf); the Camera and Filter trays show Off during the intro.
- The Moon's turnBack swings it to its near side (stimming-0b4l).
- No 'ready' state the UI can read: the bar, rail and moon labels each guess the intro's phase on their own.
- The dissolve, restore and turnBack timings are separate constants (HOLD_MS, FADE_MS, POSE_FADE_MS, RETURN_MS).

- [ ] Tom names what the entry and the ready moment should feel like
- [ ] One phase state (priming, gliding, holding, releasing, returning, ready) others can read
- [ ] Build; Tom judges live
- [ ] Committed and pushed

Superseded by stimming-ku32 (APOAPSIS IV B1).
