---
# stimming-pzq6
title: 'Toys: context loss and fail line on every GPU toy (Kintsugi done)'
status: in-progress
type: bug
created_at: 2026-11-29T06:57:59Z
updated_at: 2026-12-05T20:15:00Z
parent: stimming-3s8z
---

Found in modlab (stimming-eard), Plain tab.

These toys import shared/gl.js but not onContextLoss. The code standard: raw WebGL2 toys handle context loss with onContextLoss.
Each may handle loss another way; check first. Each fix runs in that toy's own chat (code-health decision 11).

- [x] kintsugi: check, fix in its chat
- [ ] shadyos: check, fix in its chat
- [ ] tornado: check, fix in its chat

Bean audit, 2026-12-05: takes in stimming-bp2b, so the scope is every GPU toy. Kintsugi is done (3a545d9).
