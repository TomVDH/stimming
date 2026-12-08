---
# stimming-ks3c
title: 'Film shutter: object motion blur from the velocity buffer (MotionBlur)'
status: in-progress
type: task
priority: normal
tags:
    - strand:fx
    - lane:claude
    - score:14
created_at: 2026-12-08T06:40:30Z
updated_at: 2026-12-08T07:10:41Z
parent: stimming-h0i6
---

Ours blurs along the camera's move only; three's MotionBlur also blurs things that move on their own. A switch and an amount on the card; the test scene's ball shows it.

- [x] Velocity pass and MotionBlur on filmbench.js
- [x] Knobs: Object blur on the Extra row; its span is the shutter, and Film's own blur stands down
- [ ] Tom looks
