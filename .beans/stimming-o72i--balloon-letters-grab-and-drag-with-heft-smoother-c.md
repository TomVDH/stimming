---
# stimming-o72i
title: 'Balloon letters: grab and drag with heft; smoother collisions'
status: completed
type: task
priority: normal
tags:
    - toy:balloons
created_at: 2026-12-14T01:36:44Z
updated_at: 2026-12-14T20:08:13Z
parent: stimming-5q2k
---

Tom, 2026-12-13: clicking and grabbing the letters is finicky and jittery; collision strange; wants it smoother, with more intent and heft.

- [x] Grab carries the letter: grip follows the pointer on a mass-scaled spring, letter swings round the grip
- [x] No auto-release on drag; release throws with averaged pointer velocity
- [x] Prick only when held still from the start
- [x] Collisions: lower bounce, no position shoves, a held letter pushes others smoothly

## Summary of Changes

Grab carries a letter on a mass-scaled spring; release throws it; prick needs a still hold; softer bounces, no position shoves; a held letter pushes others. Tom: much better (2026-12-13).
