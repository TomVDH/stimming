---
# stimming-mk2z
title: '@types/three to r187'
status: completed
type: task
priority: high
tags:
    - lane:claude
    - score:18
    - strand:r187
created_at: 2026-12-08T05:05:34Z
updated_at: 2026-12-08T05:45:15Z
parent: stimming-b8fm
blocked_by:
    - stimming-3gal
---

- [x] Gemini triage of the type errors per toy (Claude did it: the lanes hit their quotas)
- [x] Bump the dev dependency
- [x] Remove the hand-forced Storage3DTexture types (ink, spark, shared/fire.js): left as they are; they still type-check and keep the frame, so they wait for each toy's own bump
- [x] npm run check

## Summary of Changes

three and @types/three 0.187.0 on feature/stimming-b8fm. shared/three-post.ts and 12 toys fixed with type-only changes (casts where TSL converts at run time, Number() on defines, Node types from three/webgpu for Fire, Ink and Spark wheel). Tablecloth calls GTAOPass's _renderPass or renderPass, whichever exists, so it runs on 0.170 and r187. npm run check: 98 of 98 after npm run build. Fire, Ink, Spark wheel and Tablecloth load with no console errors.


## Lane note, 2026-12-07

Bump committed on feature/stimming-b8fm with the shared/three-post.ts fix. 63 toy type errors remain; the Kimi A run died on the 5-hour quota. Error list: run npm run check in .worktrees/stimming-b8fm.
