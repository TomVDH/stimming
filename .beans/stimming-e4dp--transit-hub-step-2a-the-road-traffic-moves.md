---
# stimming-e4dp
title: 'Transit hub: step 2a, the road traffic moves'
status: in-progress
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-23T12:22:56Z
updated_at: 2026-12-23T20:12:22Z
parent: stimming-vr8w
---

Tom, 2026-12-23, on the extra floors: "None, move traffic".

- [x] Pure traffic model in transit/src/traffic.ts, with tests
- [x] Cars, vans, city buses and bendy buses drive, queue and turn
- [x] Traffic lights at the junction
- [x] Idle sleep, hidden tab, reduced motion
- [x] Checked in the pane
- [x] Plan and toy doc
- [ ] Tom's look

## Where it stands

The road traffic drives on the page. The trams, trains, monorail and subway still stand still: that is the next half of step 2.
Reduced motion is not seen in the pane. GPU time is not measured.
