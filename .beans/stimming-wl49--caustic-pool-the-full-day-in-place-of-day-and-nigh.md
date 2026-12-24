---
# stimming-wl49
title: 'Caustic pool: the full day in place of Day and Night'
status: in-progress
type: task
priority: normal
created_at: 2026-12-24T05:19:53Z
updated_at: 2026-12-24T09:35:12Z
parent: stimming-nrme
blocked_by:
    - stimming-uepg
---

Tom: "ToD too must follow shared modules ideally"; "retain the good shadng udring nighttime for the different pools". His pick: the full shared day cycle.

- [x] An hour slider from `shared/daytime.js` replaces Day and Night
- [x] The sky comes from the shared sky
- [x] Each pool keeps its night lamp look
- [ ] Tom's look

## Result (2026-12-24)

- Settings has a Time slider from 0 to 24 in place of Day and Night. N runs the day on to noon or midnight.
- 13:00 and 1:00 have the light of the old Day and Night, compared in the start view and a low view. The reflected day sky is now blue; before, it was peach.
- The sun, the moon, the sky, the fill, the lamps and the ray-traced light follow the hour. The lamps come on just after sunset.
- A low sun throws the shadow of the rim on the water. Its rainbow edges and its glint fade.
- The shared modules did not change. The Dev sheet shows the Daytime rows.
- GPU time of the view, laptop, 2016 x 1504, busy computer: 5.6 to 8.5 ms.
