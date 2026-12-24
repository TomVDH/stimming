---
# stimming-nwxn
title: 'Terrarium: camera rows in the Dev sheet'
status: in-progress
type: task
created_at: 2026-12-24T19:07:00Z
updated_at: 2026-12-24T19:07:00Z
---

Tom, 2026-12-24: add camera rows. His standing rule: a scene toy shows its point of view as Dev rows under ?dev.

The camera was fixed text in the scene shader, the glass shader, the JS ray maths and the garden. It is now one object, cam, sent to both passes as uCam; the garden reads the lens and the aim at each draw.

- [x] Rows in group Camera: Eye height, Aim height, Distance, Lens
- [x] Same frame at the defaults
- [x] Garden, jar, fog and drops stay in line when the eye moves (looked at 1.9, 0.6, 3.2, 1.6 with a mist)
- [ ] Tom looks

No turn round the jar: the room has one back wall only.
