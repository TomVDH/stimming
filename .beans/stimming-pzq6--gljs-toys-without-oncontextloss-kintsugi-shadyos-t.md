---
# stimming-pzq6
title: 'gl.js toys without onContextLoss: Kintsugi, ShadyOS, Tornado alley'
status: in-progress
type: bug
created_at: 2026-11-29T06:57:59Z
updated_at: 2026-12-02T20:30:00Z
---

Found in modlab (stimming-eard), Plain tab.

These toys import shared/gl.js but not onContextLoss. The code standard: raw WebGL2 toys handle context loss with onContextLoss.
Each may handle loss another way; check first. Each fix runs in that toy's own chat (code-health decision 11).

- [x] kintsugi: check, fix in its chat
- [ ] shadyos: check, fix in its chat
- [ ] tornado: check, fix in its chat
