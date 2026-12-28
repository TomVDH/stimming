---
# stimming-c54f
title: 'Vancouver Waterfront: the ferry sails and docks'
status: completed
type: task
priority: normal
created_at: 2026-12-28T02:18:01Z
updated_at: 2026-12-28T09:30:37Z
parent: stimming-yjbi
---

Stage 3 of Vancouver Waterfront (`stimming-yjbi`), second half.

Tom, 2026-12-27: "Good, build the ferry".

- [x] A pure timetable: every 15 minutes on the viewer's own clock; the first comes in the first minute after the page opens
- [x] In at 2 to 3 m/s, slows to nothing, stays 3 to 4 minutes, leaves with the other end first
- [x] A spare ferry rests in the other dock
- [x] The block's edge cuts it, as it cuts all else in this place: its inside shows for some seconds
- [x] It shows in the water's mirror and casts a shadow
- [x] Reduced motion: both ferries stand in their docks
- [x] Tests, docs, frame time
- [x] Tom looks

Left out: the wake (its own bean and yes), and people who board (stage 5).

Tom, 2026-12-27, on the first view: "gotta zoom out a little towards the water too". Done in `view.ts`: distance 470 to 560 m, look-at depth -34 to -60.

Tom, 2026-12-27: "need more water so we can sea more eabus". The block goes 130 m further into the harbour (`BACK` in the bake script, -210 to -340). The ferry cruises at 5 m/s and bends into its dock, so each way shows for about 75 s and not 45.

## Summary of Changes

A ferry sails, docks and leaves every 15 minutes. Tom went on: 'Good, build the trains'.
