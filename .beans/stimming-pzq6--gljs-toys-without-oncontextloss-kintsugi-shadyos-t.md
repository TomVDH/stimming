---
# stimming-pzq6
title: 'Toys: context loss and fail line on every GPU toy (Kintsugi done)'
status: todo
type: bug
priority: normal
created_at: 2026-11-29T06:57:59Z
updated_at: 2026-12-06T07:23:56Z
parent: stimming-3s8z
---

Found in modlab (stimming-eard), Plain tab.

These toys import shared/gl.js but not onContextLoss. The code standard: raw WebGL2 toys handle context loss with onContextLoss.
Each may handle loss another way; check first. Each fix runs in that toy's own chat (code-health decision 11).

- [x] kintsugi: check, fix in its chat
- [ ] shadyos: check, fix in its chat
- [ ] tornado: check, fix in its chat

Bean audit, 2026-12-05: takes in stimming-bp2b, so the scope is every GPU toy. Kintsugi is done (3a545d9).

Parked 2026-12-06, docs/plans/equalize.md
