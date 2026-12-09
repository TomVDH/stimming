---
# stimming-hvy3
title: 'Railgun: reconcile the post pipeline with shared/three-post'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-09T22:21:20Z
updated_at: 2026-12-09T22:36:49Z
---

Reconcile Railgun's customized post pipeline with `shared/three-post.ts`. Keep the current K2 look. Railgun remains the reference caller for this reconciliation; no other toy adopts here.

- [x] Route Railgun's bloom through `bloomPass`, preserving its seeded dirt texture and rung-based sizing.
- [x] Reuse `FILM_GRADE` for the shared hash, base tone and vignette math in both the standard grade and Railgun's custom pass.
- [x] Keep Railgun-only flares, distortion, heat shimmer, god rays, Villeneuve curve, reset veil, zoom and letterbox in Railgun.
- [x] Build/type-check: 98 projects, 0 errors. Tests: 858 passed.
- [ ] Visual frame comparison in the in-app pane. The pane's sole server serves the main checkout, not this worktree; check the PR build before sign-off.
- [ ] Commit, push branch, open PR and get review before merge.

`shared/three-post.ts` now exports `FILM_GRADE` (hash, base-tone and vignette GLSL); both `filmGrade()` and Railgun's one-pass K2 grade use it. `bloomPass()` accepts caller dirt and a scale callback. Railgun passes its existing seeded dirt canvas and preserves rung 2 half-scale. Railgun-only effects stay in the same pass. Shared-module docs and the Railgun doc record the new boundary.

Tom authorized the post and FFT-sharing work on 2026-12-09. This bean covers post only. The FFT ocean step needs its own bean and worktree after this change lands.
