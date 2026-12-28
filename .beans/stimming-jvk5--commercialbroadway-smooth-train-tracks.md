---
# stimming-jvk5
title: 'Commercial–Broadway: smooth train tracks'
status: completed
type: task
created_at: 2026-12-28T03:30:13Z
updated_at: 2026-12-28T03:30:13Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "letsalso smoothen the skytrain tracks"

- [x] bake/map.py rounds the corners of all five tracks
- [x] Tested: no corner over 2 degrees

## Summary of Changes

A mean over 7 m to each side, and points a centimetre from the curve. path() finds its piece by halves, since a line has more points now.
