---
# stimming-8e9z
title: 'Planetarium: Settings Detail and Motion rows, as in Star Chart (Film blend and blur)'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T09:51:54Z
updated_at: 2026-12-14T20:08:00Z
parent: stimming-aenj
---


Tom, 2026-12-07: "add the same quality slider with movie in there to planetary and deep field pls". Tom picked both rows, as Star Chart: Detail (Low / Standard / High) and Motion (Lively / Film / Slow); movie means Film.

- [x] Detail row in place of the site Quality row; pixel ratio 1, budget, screen
- [x] Motion row: Film caps 30 fps, blends 0.15 of the last frame, blurs 0.55 of the camera move
- [x] Motion row: Slow drifts at 15 fps with the ambient motion at 0.4
- [x] A stored site Quality High reads Detail High
- [x] Check live in the pane, console clean
- [x] Doc lines in docs/toys/planetarium.md
- [x] Tom approves live; commit and push

## Parked (2026-12-07)

Tom closed the chat before the live check. The edits are out of the tree.
The patch applies to HEAD 00f1a790:
`side-session-notes/local_12eca5bd-d8a4-4f94-a2de-02a73a20d02e/planetarium-detail-motion-8e9z.patch`.

- Detail: verified in the pane; pixel ratio follows the row.
- Film: renders with a clean console; no visual check yet.
- Slow: not checked live.
- Deep Field: not started.

## Summary of Changes

Tom, 2026-12-07: "Approved, commit". Settings holds Motion (Lively, Film, Slow) and Detail (Low, Standard, High) in place of the site Quality row. Film caps 30 fps, blends and blurs in post.ts, and steps aside under a probe camera. Deep Field is not in this bean.
