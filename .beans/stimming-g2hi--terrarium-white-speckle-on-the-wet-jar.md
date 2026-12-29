---
# stimming-g2hi
title: 'Terrarium: white speckle on the wet jar'
status: completed
type: bug
priority: normal
tags:
    - toy:terrarium
created_at: 2026-12-24T18:59:26Z
updated_at: 2026-12-24T19:00:35Z
---

Tom, 2026-12-24: calm the speckle. Fine white dots cover the wet jar and read as noise on the moss and fern.

Cause: the dots are glints of the toy's own fine bead layer on the glass (terrarium/main.js, GLASS), each about one pixel. The garden picture itself is clean with the glass off.

- [x] The fine layer's glint is 0.3 of its old strength; its lens, rim and cover stay
- [x] Looked at a fully wet jar before and after, 1024 x 768, Standard
- [x] Tom looks (2026-12-24: calm enough)

## Summary of Changes

The toy's fine bead layer glints at 0.3 of its old strength (terrarium/main.js, GLASS). The larger beads are unchanged.
