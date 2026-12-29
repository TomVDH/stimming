---
# stimming-uepg
title: 'Caustic pool: a freer camera, down to a low view across the water'
status: completed
type: task
priority: normal
tags:
    - toy:pool
created_at: 2026-12-24T05:19:53Z
updated_at: 2026-12-24T09:16:35Z
parent: stimming-nrme
---

Tom: "ensure the camera works a bit better and we can more flexibly orbit around". His pick: free orbit with limits. The tilt stops at 50 degrees from straight down today.

- [x] Wider tilt, down to a low view across the water
- [x] Soft start and stop
- [x] A limit on the pan
- [x] The camera's place shows as Dev rows (`?dev`)
- [x] Tom's look (2026-12-24: "Looks right")

## Result (2026-12-24)

- The tilt goes from 6 to 76 degrees. The top of the frame stays under the horizon, so no sky is needed.
- The camera follows the hand on a spring with no overshoot.
- Shift and a drag, or two fingers, move the view. Close up, the view reaches the edge of the pool; far out, it stays on the centre.
- Dev rows, group Camera: turn, tilt, distance, position X and Z, field of view, reset.
- The lap pool keeps its shape when the window changes size at a low tilt; before, it took its shape from the tilt of the moment.
- GPU time of the view, laptop, 2016 x 1504: 4.8 ms from above, 5.1 ms low, 5.0 ms low and close.

## Summary of Changes

The camera of Caustic pool tilts down to a low view across the water, starts and stops softly, and moves over the pool within limits. The Dev sheet shows its place.
