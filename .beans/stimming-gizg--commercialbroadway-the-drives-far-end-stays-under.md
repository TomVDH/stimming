---
# stimming-gizg
title: 'Commercial–Broadway: the Drive''s far end stays under its traffic'
status: completed
type: bug
priority: normal
created_at: 2026-12-28T01:57:30Z
updated_at: 2026-12-28T01:58:36Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "Fix the Drive's end"

From behind, the road of the Drive past the bridge sank with the strip, but its painted lines and its traffic stayed in the air.

- [x] The road stays, as Broadway does
- [x] Seen from behind, from the side and from the first view

## Summary of Changes

streets() in scene/land.ts put every road behind the trench in the sinking kind. Now only the small lanes go there.
