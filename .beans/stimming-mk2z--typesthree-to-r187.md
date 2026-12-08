---
# stimming-mk2z
title: '@types/three to r187'
status: in-progress
type: task
priority: high
tags:
    - lane:claude
    - score:18
    - strand:r187
created_at: 2026-12-08T05:05:34Z
updated_at: 2026-12-08T05:26:48Z
parent: stimming-b8fm
blocked_by:
    - stimming-3gal
---

- [ ] Gemini triage of the type errors per toy
- [ ] Bump the dev dependency
- [ ] Remove the hand-forced Storage3DTexture types (ink, spark, shared/fire.js)
- [ ] npm run check


## Lane note, 2026-12-07

Bump committed on feature/stimming-b8fm with the shared/three-post.ts fix. 63 toy type errors remain; the Kimi A run died on the 5-hour quota. Error list: run npm run check in .worktrees/stimming-b8fm.
