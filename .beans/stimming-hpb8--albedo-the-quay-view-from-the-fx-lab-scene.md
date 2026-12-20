---
# stimming-hpb8
title: 'Albedo: the quay view, from the FX lab scene'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T08:00:11Z
updated_at: 2026-12-20T08:02:01Z
parent: stimming-nbht
---

Tom, 2026-12-19: 'spin a subsession up to bring any improvements we do to the albedo scene to the toy if it's good -- the quay view for isntance'.
Only parts Tom approved go in. Approved so far: the quay view and the far city.

- [x] No other session edits albedo/ (checked every worktree, 2026-12-20)
- [x] Compare the toy with the lab scene
- [ ] Tom picks the route (A: near layer in the toy's renderer; B: port to 0.186.1)
- [ ] Tom picks: opening view or a pick
- [ ] Terrace, parapet, rail, lamp, block and red pipe in front of the bay
- [ ] The sun's shadow map on the city
- [ ] Runs at day, 17:10 and night; weather, ocean, clouds, mirror, rain, 24 h slider kept
- [ ] Reduced motion, idle page, Standard quality, phone frame
- [ ] docs/toys/albedo.md
- [ ] Tom's yes

## Findings (2026-12-20)

- Route A recommended: B has no WebGPU half for the sea, the foam, the spray or the cloud deck.
- The toy's sun at 17:10 stands 129 degrees left, behind the camera; the lab scene's stands 41 degrees left. The approved light needs the lab's turn.
- Waits for Tom: route, opening view or pick, sun path.
