---
# stimming-nryp
title: 'Gas giant dive: restore uniform buffer reads for the first cavity'
status: completed
type: bug
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T21:36:02Z
updated_at: 2026-12-21T21:39:55Z
---

Benchmarked 1000 × 650 at −18 km with adaptive reductions disabled. Wet rolling bake: old custom 24.82/24.29 ms, initial Three 34.34/34.85 ms, revised 24.69/24.71 ms. Three buffer now binds the float table directly.
