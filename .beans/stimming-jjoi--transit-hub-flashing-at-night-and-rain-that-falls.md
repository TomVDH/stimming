---
# stimming-jjoi
title: 'Transit hub: flashing at night, and rain that falls in layered waves'
status: completed
type: bug
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T06:43:32Z
updated_at: 2026-12-25T07:17:02Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "so so so much flashing -- esp at night -- loks quite unnatural -- and the precip comes in layered waves..".

- [x] Measure what flashes, part by part
- [x] No flashing at night
- [x] Rain with no layers or waves
- [x] Tests, docs
- [x] Tom's look (2026-12-25: "Good")

## Notes

- Waves: a drop's speed followed its height at the start, so after about 11 s all drops stood in one layer. The other toys with precipfield take the speed from another random number.
- Flashing, as the mean change from frame to frame at night in heavy rain: 1.63 before, 0.58 now. With no rain it is 0.34 to 0.45, which is the traffic itself. Causes: far lamps in the puddles, smaller than a pixel and nine times as bright, and drops that lit up at the lamps.
- The puddles stayed on when GI and ray tracing was off. They follow the switch now.

## Summary of Changes

No flashing lamps in the puddles or the rain, no layers in the rain, and all reflections follow the GI and ray tracing switch.
