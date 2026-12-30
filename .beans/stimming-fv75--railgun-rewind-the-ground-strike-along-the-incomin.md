---
# stimming-fv75
title: 'Railgun: rewind the ground strike along the incoming path'
status: completed
type: task
priority: normal
tags:
    - toy:railgun
created_at: 2026-12-20T10:11:54Z
updated_at: 2026-12-20T10:13:46Z
parent: stimming-5djl
---

- [ ] Reverse the rock and trail during the game-over rewind.
- [x] Verify the cut, reduced motion and normal shot reset.

## Summary of Changes
Game-over rewind retraces the impact path with the rock still in the struck state. Reused the existing trail anchor. Verified the climb at three viewport sizes with marched storms, the normal reset, and simulated reduced motion. Strict Railgun type check and 27 tests passed. NEXT: Tom reviews the rewind before the destruction pass.
