---
# stimming-y88e
title: 'Commercial–Broadway: the mountains go on to the north-east'
status: completed
type: task
priority: normal
created_at: 2026-12-28T02:46:00Z
updated_at: 2026-12-28T02:47:03Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "The north-east peaks", then "Yes, download it" for the height tile N49 W123 (44.2 MB, Copernicus GLO-30, free with credit, kept on this computer only).

- [x] The outlines go on to the east, where the land is flat
- [x] The part that Tom saw stays the same
- [x] Credits, docs, tests

## Summary of Changes

bake/ridge.py reads both squares and goes on to heading 93, where the land is flat. The old part is the same but for 78 numbers at its right end, where the first square had ended too early. The outlines are about 8,000 triangles now, still one draw call.
