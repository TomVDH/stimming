---
# stimming-w7mq
title: 'Planetarium: load the world maps one world at a time'
status: in-progress
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-23T08:00:00Z
updated_at: 2026-12-23T08:00:00Z
parent: stimming-epwx
---

Tom, 2026-12-23: yes. Every visit loaded 29 maps, 12.7 MB. The report is in stimming-qzk5.

- [x] A planet and its moons load on their first visit; the opening world loads at boot
- [x] The fade to black holds until the maps stand, 10 s at most
- [x] A failed map leaves the grey globe; the next visit tries again
- [x] 21 worlds and moons: the same still picture as before (`?gl`, headless)
- [ ] Check on a real GPU, `?gl` and `?gpu`
- [ ] Tom's look at a first visit to Mars on his own connection
