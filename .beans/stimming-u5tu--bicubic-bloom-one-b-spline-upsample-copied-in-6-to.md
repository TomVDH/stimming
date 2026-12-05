---
# stimming-u5tu
title: 'Bicubic bloom: one B-spline upsample, copied in 6 toys'
status: draft
type: feature
created_at: 2026-11-29T19:04:36Z
updated_at: 2026-12-05T20:15:00Z
parent: stimming-3s8z
---

6 toys patch the same B-spline bicubic upsample into their bloom: bsw() (B-spline weights) and bic() (bicubic tap). Found by the 2026-11-29 GLSL name scan (docs/inventory-stack.md, Gaps).

Plan: docs/plans/shared-modules.md (Phase 2).

Files: fireworks/index.html, ice/index.html, launch/index.html, meteor/index.html, observatory/src/post/bloom.ts, railgun/src/post/bloom.ts (spark/legacy.html too).

The three.js toys patch UnrealBloomPass's shader text. glow.js (raw WebGL2) could take the same upsample as an option.

- [ ] Diff the copies
- [ ] Decide the home: glow.js option, or a bloomPass helper for three.js (code-health decision 6)
- [ ] Tom's yes before any shared/ file
- [ ] Adopt one toy at a time, with a same-frame check
