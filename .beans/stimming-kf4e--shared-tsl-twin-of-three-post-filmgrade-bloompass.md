---
# stimming-kf4e
title: 'shared: TSL twin of three-post (filmGrade, bloomPass, bokehPass)'
status: completed
type: task
priority: normal
created_at: 2026-12-19T12:23:39Z
updated_at: 2026-12-19T12:32:40Z
parent: stimming-46nv
---

shared/three-post-tsl.ts for WebGPURenderer, with three-post.ts's setting names. Defaults are exported from three-post.ts. Tom's yes: 2026-12-19.

- [x] Export defaults from three-post.ts
- [x] shared/three-post-tsl.ts and its build line
- [x] Sonder's post.js and lab use it
- [x] Parity, type check and tests

## Summary of Changes

- three-post.ts exports BLOOM_DEFAULTS, GRADE_DEFAULTS, BOKEH_DEFAULTS; values unchanged.
- shared/three-post-tsl.ts: the TSL twins, moved from the Sonder lab.
- Lab on WebGPU with rain: whole chain 0.57 of 255 from WebGL; rain 10.41 against 10.37. ?gl: 1.62; 9.28.
- shared tsconfig type check clean. npm test: 3 failures (devwires glow.neon, leaf tree, query-flags CRLF), not in these files.
- The page is sonder/next.html. It runs on WebGPU with this chain.
- Page rain at ?storm=0.6&tower=0, reduced motion, 1407x1065, level of 255: WebGPU 6.45, WebGL toy 7.18. Without rain: 26.00 and 26.20.
- Earlier "?gpu" looks at sonder/ loaded the WebGL toy, not this page.
