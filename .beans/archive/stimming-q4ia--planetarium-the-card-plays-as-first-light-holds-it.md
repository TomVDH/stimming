---
# stimming-q4ia
title: 'Planetarium: the card plays as First light holds its last frame'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:36:15Z
updated_at: 2026-12-14T20:07:22Z
parent: stimming-aenj
---


Tom, 2026-12-07: 'we want the info card to display when the probe filter has settled on the final image -- but is yet to release'.

With the whole-disc landing (stimming-5vd7) the card never played: it only played on arriving at the full view. Now the glide's arrival at the landing (landOf) plays it at once, during First light's 1.5 s hold; zooming on fades it as before. main.ts onMove and onArrive.

- [x] Card at the landing, played at once
- [x] Toy doc
- [x] Committed and pushed
