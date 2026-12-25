---
# stimming-c8r5
title: 'East Van: the alley diorama, a Blender trial'
status: in-progress
type: task
tags:
    - toy:eastvan
created_at: 2026-12-25T08:57:19Z
updated_at: 2026-12-25T08:57:19Z
parent: stimming-fyt4
---

Tom, 2026-12-25: "let's try with blender first here for the heck of it". The three.js version waits in stimming-ivh5.

`eastvan/blender/export.mjs` writes the Drive view's real data as JSON; `eastvan/blender/build.py` builds, lights and renders it headless. The .blend and the renders stay local in `eastvan/blender/out/`.

- [x] Build the scene from the real alley, city and mountains
- [x] Two low houses in place of the apartment block (fiction)
- [x] First evening picture
- [ ] Tom judges the look
- [ ] What works goes to stimming-ivh5 as the target
