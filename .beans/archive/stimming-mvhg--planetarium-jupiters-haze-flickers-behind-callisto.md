---
# stimming-mvhg
title: 'Planetarium: Jupiter''s haze flickers behind Callisto'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:40:56Z
updated_at: 2026-12-14T20:12:30Z
parent: stimming-aenj
---


Tom, 2026-12-07: 'haze flickering has now come for jupiter again when looking at calisto with it in the bg'.

Same cause as stimming-3jau: Jupiter's air shell z-fights its clouds. From Callisto the eye is near the focus, so the near plane is small (0.42) while Jupiter stands 800 units out: depth steps there are about d^2 / near * 2^-23 = 0.18, and the shell is 0.044 thick. The NEAR_GAP fix only helps a far eye. Fix: shellFade() fades each air shell where it is thinner than eight depth steps, every frame. Checked: from Callisto, Jupiter's shell 0; on Jupiter, 1 through the intro (near 1012 and 624) and after (near 0.42).

- [x] shellFade in world/airshell.ts, called per frame in main.ts
- [x] Toy doc
- [x] Committed and pushed
