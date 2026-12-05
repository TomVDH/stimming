---
# stimming-7j45
title: 'Smoke: smPhase comment gives the opposite sign to the toys'
status: todo
type: bug
created_at: 2026-11-29T06:57:58Z
updated_at: 2026-12-05T20:15:00Z
parent: stimming-3s8z
---

Found in modlab (stimming-eard), Smoke tab.

shared/smoke.js says smPhase(c, g) takes the cosine between the eye and the light, seen from the smoke: dot(toEye, toLight).
Most toys pass dot(rd, toLight), the opposite sign: Lava coast, Pickle, Ship launch, Supercon, Cloud bottle. With g > 0 the comment's sign brightens front light, not back light.

Fix the comment only; the maths stays. A change in shared/ needs Tom's yes first.

- [ ] Tom's yes
- [ ] Rewrite the comment to match the toys' use
