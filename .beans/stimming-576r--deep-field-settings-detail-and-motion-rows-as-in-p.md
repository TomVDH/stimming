---
# stimming-576r
title: 'Deep Field: Settings Detail and Motion rows, as in Planetarium (Film blend and blur)'
status: todo
type: task
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-07T10:06:33Z
updated_at: 2026-12-14T20:08:15Z
parent: stimming-jld0
---


Tom, 2026-12-07: "add the same quality slider with movie in there to planetary and deep field pls". Planetarium shipped it (stimming-8e9z); Deep Field waits ("Not now").

Same stack as Planetarium: WebGPURenderer, RenderPipeline in src/post.ts, quality: true in src/ui/bar.ts. Copy from the Planetarium commit for stimming-8e9z.

- [ ] Detail row (Low / Standard / High) in place of the site Quality row; a stored site Quality High reads High
- [ ] Motion row (Lively / Film / Slow): Film caps 30 fps, blends 0.15 of the last frame, blurs 0.55 of the camera move; Slow drifts at 15 fps, ambient motion at 0.4
- [ ] Fit the Film pass into Deep Field's own post.ts pipeline
- [ ] Claim deepfield/ files with sibling chats first
- [ ] Check live in the pane, console clean
- [ ] Doc lines in docs/toys/deepfield.md
- [ ] Tom approves live; commit and push
