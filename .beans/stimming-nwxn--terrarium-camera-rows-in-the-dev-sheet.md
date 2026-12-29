---
# stimming-nwxn
title: 'Terrarium: camera rows in the Dev sheet'
status: completed
type: task
priority: normal
tags:
    - toy:terrarium
created_at: 2026-12-24T19:07:00Z
updated_at: 2026-12-24T19:17:50Z
---

Tom, 2026-12-24: add camera rows. His standing rule: a scene toy shows its point of view as Dev rows under ?dev.

The camera was fixed text in the scene shader, the glass shader, the JS ray maths and the garden. It is now one object, cam, sent to both passes as uCam; the garden reads the lens and the aim at each draw.

- [x] Rows in group Camera: Eye height, Aim height, Distance, Lens
- [x] Same frame at the defaults
- [x] Garden, jar, fog and drops stay in line when the eye moves (looked at 1.9, 0.6, 3.2, 1.6 with a mist)
- [x] Tom looks (2026-12-24: works)

No turn round the jar: the room has one back wall only.

## Summary of Changes

The camera is one object, cam, in terrarium/main.js. Both passes take it as uCam, and the garden reads the lens and the aim at each draw. Four Dev rows in group Camera change it.
