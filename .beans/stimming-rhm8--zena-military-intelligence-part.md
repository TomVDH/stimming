---
# stimming-rhm8
title: 'Zena: Recon mode, thermal survey and risk marks'
status: todo
type: feature
priority: normal
tags:
    - shelf:link
    - lane:claude
    - toy:drone
created_at: 2026-11-17T22:40:05Z
updated_at: 2026-12-18T18:48:09Z
parent: stimming-vk1p
blocked_by:
    - stimming-a82o
---

Design with Tom before building.

Tom, 2026-11-17: one of the four parts. Tom, 2026-12-18: now a link-only mode under the hub (`drone/zd1000/`). Recon with the onboard feed: night vision, FLIR, and marks on risk areas. No enemy combatants.

A survey sortie over the dusk field and a small site. The gimbal feed has three looks:
- Day: the mono feed, as now (`drone/feed.js`)
- NVG: `nvg/tube.js`, imported as Railgun's sight does. The main Zena view stays free of the tube (`docs/toys/drone.md`)
- FLIR: the shared thermal look, white-hot, black-hot and iron

The pilot marks risk areas. Each mark logs a position and a still for an end-of-sortie report:
- Heat faults: a hot transformer, a roof heat leak, a warm buried pipe, a failing HVAC unit
- Search and rescue: a person who needs help
- Site security: an open gate, a vehicle with a warm engine where none should be, a broken fence

No combatants, no weapons, no target lock. A person is only ever "needs help".
ZenaTech markets the ZD1000 for ISR with thermal or IR sensors and live data (sources in stimming-goq5).

Blocked by the shared thermal look (stimming-a82o).

## Checklist

- [ ] Design talk with Tom
- [ ] Scene props with heat values
- [ ] Look switch: day, NVG, FLIR
- [ ] Mark a find; the log
- [ ] Sortie end card
- [ ] Reduced motion; 1280 x 800, 375 x 812, 812 x 375; clean console
- [ ] Tom looks
