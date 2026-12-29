---
# stimming-12a3
title: 'Transit hub: clean up the light, the reflections and the settings'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T07:00:03Z
updated_at: 2026-12-25T07:17:02Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "How fucking messy is this toy!", then "Yes, clean it up". No new features.

- [x] One path for the probes, the rays and all reflections; light.ts in parts, with the same picture as before
- [x] Settings and Dev rows: fewer own rows, in clear groups
- [x] Sawtooth shadows at low sun
- [x] Headlamps light the road
- [x] No rain under the bus shelters
- [x] Tests, docs
- [x] Tom's look (2026-12-25: "Good")

## Notes

- The new parts give the same picture as the old light.ts: seven views, the same pixel for pixel.
- 8 camera limit rows went. All saved values stay, since no row changed its id.

## Summary of Changes

light.ts is in six parts with one switch. The Dev sheet has clear groups. Low-sun shadows, headlamps on the road and rain under the shelters are fixed.
