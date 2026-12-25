---
# stimming-2dnp
title: 'Transit hub: a frame costs less, with the same picture'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T00:43:57Z
updated_at: 2026-12-25T00:53:35Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "Yes, make it faster". Measured 33 to 39 fps in the first view; the goal is 60.

- [x] Measure the parts of a frame
- [x] Bake where the sun is full or gone: tried, 5% faster and 0.2 to 0.6% of the pixels changed, so left out
- [x] Draw the depth of the block first: 7 to 13% less, no pixel changed
- [x] Same picture, compared pixel by pixel
- [x] Tests, docs
- [ ] Tom's look, live

The 33 to 39 fps came from a hidden pane, and such a reading is false. A frame costs 5 to 6.5 ms. The frame rate in view is still to measure.

Parts of a frame of 6 ms: geometry 1.2, plain light and shadows 1.8, bounced light 1.5, surfaces 1, traced sun 0.4, shadow map 0.3.
