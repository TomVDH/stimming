---
# stimming-wudc
title: 'Tornado alley: perf pass on Mac, PC and phone'
status: in-progress
type: task
priority: normal
created_at: 2026-11-29T05:54:26Z
updated_at: 2026-11-29T05:58:23Z
parent: stimming-dwwg
---

Tom, 2026-11-28: "This and Tornado Alley are in need of major performance improvements". Slow on this Mac in the pane, on the RTX 3070 PC and on a phone or laptop. Follows stimming-2ftc.

Rules: one perf change at a time. Do not change the look unless Tom picks it. Tom judges each change live, in motion.

- [x] Time the frame by pass in the pane (M3 Pro)
- [ ] One change at a time; ms before and after here
- [ ] Tom checks each live

## Profile (2026-11-28, Apple M3 Pro, in-app pane)

Three F4.5, `?qa&tor=F4.5,F4.5,F4.5&glass=0&age=50`. Wall clock, each frame waited out with a pixel read, history on. At 1.8 MP: frame 69 to 73 ms, the storm pass 46 to 48 ms (about 65 %). The slow-frame ladder drops the canvas to 1,008 x 752 (0.76 MP): frame 41 ms, the pass 26 ms.

## Change 1: the storm pass at 0.35 of the frame, not 0.5

The history's jitter builds the detail back over a few frames. Changes the look: softer until it settles.

| Storm pass size | Frame 1.8 MP | Pass 1.8 MP |
|---|---|---|
| 0.5 | 69 to 73 | 48 |
| 0.4 | 58.6 | 32.4 |
| 0.35 | 54.4 to 54.7 | 28.4 |

At 0.76 MP: frame 41 to 30 ms, the pass 26 to 17 ms.

Tom, 2026-11-28: change 1 judged live, "Yes, commit it".
