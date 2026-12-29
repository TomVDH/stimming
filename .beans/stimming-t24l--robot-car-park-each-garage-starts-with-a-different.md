---
# stimming-t24l
title: 'Robot car park: each garage starts with a different number of cars, from empty to very full'
status: in-progress
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-24T10:47:16Z
updated_at: 2026-12-24T19:18:51Z
parent: stimming-i9j0
---

Tom, 2026-12-24: "also have all garages start in various states of full ness -- truly from empty to half to extremely full -".

- [x] A pallet can stand empty in every garage, and the machine can bring an empty one for a new car
- [x] Each load and each Reset picks a fullness, from empty to very full
- [x] A car can come in with none leaving, and leave with none coming in
- [x] Fetch, Rush hour and Slow TV work in an empty garage
- [x] Checked on the page in all five garages, doc updated
- [ ] Tom's verdict

Five levels: empty, about a fifth, about half, about four fifths, full. `src/fullness.ts` picks one, never the same twice in a row. `?full=0.5` sets the first one.

A tap on an empty pallet lets the next car in. In Slow TV one car in four only comes in, and one in four only leaves.

- [x] In Slow TV most cars come or go on their own: 4 in 10 only come in, 4 in 10 only leave. A full garage swaps half of the time (Tom, 2026-12-24)
