---
# stimming-h9xj
title: 'motorway: quality reset missing; fogT defined twice'
status: completed
type: bug
priority: normal
tags:
    - toy:motorway
created_at: 2026-11-15T07:10:41Z
updated_at: 2026-12-14T20:06:53Z
parent: stimming-3s8z
---


A new quality choice does not reset the slow-frame step (`onQuality` misses it). `fogT` is defined twice: in `COMMON` (:383) and in the sprite shader (:824). Found by the modularization audit. Fix in this toy's own chat.
