---
# stimming-o72i
title: 'Balloon letters: grab and drag with heft; smoother collisions'
status: in-progress
type: task
priority: normal
created_at: 2026-12-14T01:36:44Z
updated_at: 2026-12-14T01:40:38Z
parent: stimming-5q2k
---

Tom, 2026-12-13: clicking and grabbing the letters is finicky and jittery; collision strange; wants it smoother, with more intent and heft.

- [x] Grab carries the letter: grip follows the pointer on a mass-scaled spring, letter swings round the grip
- [x] No auto-release on drag; release throws with averaged pointer velocity
- [x] Prick only when held still from the start
- [x] Collisions: lower bounce, no position shoves, a held letter pushes others smoothly
