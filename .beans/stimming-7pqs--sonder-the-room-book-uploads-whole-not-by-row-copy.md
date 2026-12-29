---
# stimming-7pqs
title: 'Sonder: the room book uploads whole, not by row copy (main thread waited on the GPU every frame)'
status: completed
type: task
tags:
    - toy:sonder
created_at: 2026-12-15T19:47:37Z
updated_at: 2026-12-15T19:47:37Z
parent: stimming-msj1
---

Profiled on Metal in the pane, 2026-12-15: 20.5 s of a 22 s capture sat in gl.getParameter, called by renderer.copyTextureToTexture from book.flush (rooms.js). Frames ran at p50 69 ms. flush now sets needsUpdate on the 512x512 book (1 MB): p50 30 to 39 ms and the main thread 91% idle over 10 s. Shared file; Tom asked to find the hangs on Metal first.

- [x] Second step (2026-12-15): rows write straight into the texture with texSubImage2D (no copyTextureToTexture, no getParameter): one write per run of changed rows, or one block when more than 32 runs. Counted in the pane: 0 getParameter calls in 5 s; book bytes down from about 2 MB x 35 a second to what changed.
