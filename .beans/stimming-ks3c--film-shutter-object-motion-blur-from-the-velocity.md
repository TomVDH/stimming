---
# stimming-ks3c
title: 'Film shutter: object motion blur from the velocity buffer (MotionBlur)'
status: completed
type: task
priority: normal
tags:
    - strand:fx
    - lane:claude
    - score:14
created_at: 2026-12-08T06:40:30Z
updated_at: 2026-12-13T21:47:46Z
parent: stimming-h0i6
---


Ours blurs along the camera's move only; three's MotionBlur also blurs things that move on their own. A switch and an amount on the card; the test scene's ball shows it.

- [x] Velocity pass and MotionBlur on filmbench.js
- [x] Knobs: Object blur on the Extra row; its span is the shutter, and Film's own blur stands down
- [ ] Tom looks

## Summary of Changes

Built and committed in the Camera card (fxlab/filmbench.js). Tom's look moves to the parent stimming-h0i6, one checklist for the whole card (2026-12-13 bean clean-out).
