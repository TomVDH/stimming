---
# stimming-sm0c
title: 'Commercial–Broadway: no column of the guideway hangs in the air'
status: completed
type: bug
priority: normal
created_at: 2026-12-28T02:17:20Z
updated_at: 2026-12-28T02:19:15Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "Fix the column"

From behind, a column of the guideway on the strip north of the trench hung in the air when the strip sank.

- [x] The column on the strip sinks with it, and those on the north bank go down to the floor of the trench
- [x] Seen from behind, from the side and from the first view

## Summary of Changes

guideway() in scene/rail.ts puts the column on the strip in the earth kind. The two columns on the north bank end on the trench floor. A first try made the column longer; it then hung under the block, with a black stripe.
