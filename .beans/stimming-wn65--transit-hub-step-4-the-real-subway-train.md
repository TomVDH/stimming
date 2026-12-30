---
# stimming-wn65
title: 'Transit hub: step 4, the real subway train'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-23T20:53:57Z
updated_at: 2026-12-23T21:09:07Z
parent: stimming-vr8w
---

Tom, 2026-12-23: "Real subway train". Replaces the grey boxes on both subway lines.

- [x] Car body, cab, bogies, doors and inside at true size
- [x] Doors open while it stands
- [x] Checked in the pane from all sides
- [x] Tests, plan, toy doc
- [x] Tom's look (2026-12-23: "Train is good")

## Summary of Changes

`scene/subway.ts` builds the cab car and the middle car. `scene/kit.ts` holds the paint, glass, lamps and door leaves for all later vehicles. `rail.ts` times the doors, and people board at the real doors. The third rail is in. Pushed as f4bcffc6e.
