---
# stimming-k8rj
title: 'sand: quality change does not reset the slow-frame step'
status: todo
type: bug
priority: normal
tags:
    - toy:sand
created_at: 2026-11-15T07:10:41Z
updated_at: 2026-12-14T20:12:27Z
parent: stimming-3s8z
---

A new quality choice does not reset the slow-frame step: `onQuality` misses it. Found by the modularization audit. Fix in this toy's own chat.
