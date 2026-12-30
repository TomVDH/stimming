---
# stimming-y5mx
title: 'Sonder: each room names its flat, so one flat has one household'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-18T00:03:15Z
updated_at: 2026-12-18T00:04:49Z
parent: stimming-msj1
---

Tom, 2026-12-17: "Yes, add it" (the flat on each room in the shared tower plans).

- [x] `planRooms` in shared/megacity/vancouver.js puts `suite` on each home
- [x] `households` in sonder/lives.js groups the rooms of a floor by suite; the living room picks the story
- [x] A label points at a lit room of the flat first
- [x] Checked on the main tower

## Summary of Changes

Each home from planRooms carries its flat. households gives a flat one set of people and one story; a label points at a lit room first. Checked: the drawn hero (bay) in the Browser pane, all sides, three views; the model's plans by a Node script (488 rooms, 208 flats).
