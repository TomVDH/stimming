---
# stimming-8e9z
title: 'Planetarium: Settings Detail and Motion rows, as in Star Chart (Film blend and blur)'
status: todo
type: task
priority: normal
created_at: 2026-12-07T09:51:54Z
updated_at: 2026-12-07T10:00:19Z
parent: stimming-aenj
---

Tom, 2026-12-07: "add the same quality slider with movie in there to planetary and deep field pls". Tom picked both rows, as Star Chart: Detail (Low / Standard / High) and Motion (Lively / Film / Slow); movie means Film.

- [ ] Detail row in place of the site Quality row; pixel ratio 1, budget, screen
- [ ] Motion row: Film caps 30 fps, blends 0.15 of the last frame, blurs 0.55 of the camera move
- [ ] Motion row: Slow drifts at 15 fps with the ambient motion at 0.4
- [ ] A stored site Quality High reads Detail High
- [ ] Check live in the pane, console clean
- [ ] Doc lines in docs/toys/planetarium.md
- [ ] Tom approves live; commit and push

## Parked (2026-12-07)

Tom closed the chat before the live check. The edits are out of the tree.
The patch applies to HEAD 00f1a790:
`side-session-notes/local_12eca5bd-d8a4-4f94-a2de-02a73a20d02e/planetarium-detail-motion-8e9z.patch`.

- Detail: verified in the pane; pixel ratio follows the row.
- Film: renders with a clean console; no visual check yet.
- Slow: not checked live.
- Deep Field: not started.
