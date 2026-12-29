---
# stimming-s35x
title: 'Beer pour: start-up can still time out'
status: todo
type: bug
priority: normal
tags:
    - toy:beer
created_at: 2026-11-30T08:32:16Z
updated_at: 2026-12-14T20:12:23Z
---


2026-11-30: the page frees its renderer on pagehide and init gets 20 s; reloads now start in 50 to 150 ms. One 'The renderer did not start' still showed at 20 s in the in-app pane, likely while it was hidden.

- [ ] Find whether a hidden or background tab stalls WebGPU init
- [ ] If so, wait for visibility before init, or fall back to WebGL2 on a fresh canvas
- [ ] Check on Windows
