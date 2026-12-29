---
# stimming-hk1a
title: 'Prism: move its own bloom to the shared three.js bloom'
status: in-progress
type: task
priority: normal
tags:
    - toy:prism
created_at: 2026-12-14T00:26:53Z
updated_at: 2026-12-14T20:11:51Z
parent: stimming-mu4k
---

Prism draws its own bloom: a five-tap down chain, four mips, a tent up pass (prism/src/main.ts, FS_DOWN, FS_UP, drawLight). AGENTS.md Direction (Tom, 2026-12-13) calls a toy's own effect a copy. The shared path is bloomPass in shared/three-post.ts (Observatory is the reference; fxlab card Three post).

Tom said yes to this bean on 2026-12-13.

- [x] Read three-post.ts bloomPass and its fxlab card; check it fits Prism's additive beam targets (half float, no scene, a full-screen composite)
- [x] Import flashguard-three.js before bloomPass; add UnrealBloomPass to the importmap word for word from docs/standards/code.md
- [x] Replace FS_DOWN, FS_UP and the mip targets with bloomPass; keep the glow target and the dust term
- [ ] Match today's look: strength 0.5, radius 0.55 set blind; Tom tunes by eye
- [x] If bloomPass falls short (it fits: no shared change), stop: a shared change needs its own bean and Tom's yes
- [x] Build, type check; Tom looks
- [x] Commit: Prism: shared bloom (bean)

## Summary of Changes

Prism's five-tap down chain, tent up pass and four mip targets are gone. bloomPass from shared/three-post.ts reads the half-size glow target and blends back onto it; flashguard-three.js loads first. The toy turns off lens dirt and halation (a lab table has no lens) and narrows the knee, since beam glow is not HDR. No shared file changed. Headless Edge: no console errors.

Tom, 2026-12-13: full shared module, per-toy overrides as options (stimming-l7ne). Prism now keeps the shared lens dirt and halation.
