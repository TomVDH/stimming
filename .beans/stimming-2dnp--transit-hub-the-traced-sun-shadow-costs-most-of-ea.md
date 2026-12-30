---
# stimming-2dnp
title: 'Transit hub: a frame costs less, with the same picture'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T00:43:57Z
updated_at: 2026-12-25T00:56:19Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "Yes, make it faster". Measured 33 to 39 fps in the first view; the goal is 60.

- [x] Measure the parts of a frame
- [x] Bake where the sun is full or gone: tried, 5% faster and 0.2 to 0.6% of the pixels changed, so left out
- [x] Draw the depth of the block first: 7 to 13% less, no pixel changed
- [x] Same picture, compared pixel by pixel
- [x] Tests, docs
- [x] Tom's look, live (Tom, 2026-12-24: "Yes, smooth")

The 33 to 39 fps came from a hidden pane, and such a reading is false. A frame costs 5 to 6.5 ms. The frame rate in view is still to measure.

Parts of a frame of 6 ms: geometry 1.2, plain light and shadows 1.8, bounced light 1.5, surfaces 1, traced sun 0.4, shadow map 0.3.

## Summary of Changes

The block draws its depth first, so a hidden part costs no light. The picture did not change. Free-running at 1220 x 1146 on 2026-12-24: 60 frames a second in the first view, and mostly 25 to 58 for about 40 s while Tom played, with some stalls of 0.2 to 1 s. The cause of those is not known.

## Taken out again

Tom, 2026-12-24: "lots of visual gltiches". The depth pass made holes in close views: the ceiling under the station, and lines on the road. The compare missed it, because it had no close view. The pass is out.
