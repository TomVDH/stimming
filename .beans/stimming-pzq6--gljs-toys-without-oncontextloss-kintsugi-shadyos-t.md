---
# stimming-pzq6
title: 'Toys: context loss and fail line on every GPU toy (Kintsugi done)'
status: todo
type: bug
priority: normal
created_at: 2026-11-29T06:57:59Z
updated_at: 2026-12-23T07:00:00Z
parent: stimming-3s8z
---

Found in modlab (stimming-eard), Plain tab.

These toys import shared/gl.js but not onContextLoss. The code standard: raw WebGL2 toys handle context loss with onContextLoss.
Each may handle loss another way; check first. Each fix runs in that toy's own chat (code-health decision 11).

- [x] kintsugi: check, fix in its chat
- [x] shadyos: check, fix in its chat
- [x] tornado: check, fix in its chat

Bean audit, 2026-12-05: takes in stimming-bp2b, so the scope is every GPU toy. Kintsugi is done (3a545d9).

Parked 2026-12-06, docs/plans/equalize.md

## 2026-12-23

ShadyOS had no handling. It now uses `onContextLoss` and rebuilds every GL object; the windows stay. Checked with `WEBGL_lose_context` in cloud Chromium.
Tornado alley handles it another way: `watch.fail` shows the GPU reset (`tornado/src/main.ts`, `webglcontextlost`). No change.
