---
# stimming-8i4t
title: 'FX lab: the Harbour scene flashes on load before the bench opens'
status: in-progress
type: bug
created_at: 2026-12-09T23:25:08Z
updated_at: 2026-12-09T23:25:08Z
---

On load, FX lab paints one frame of the Harbour stack scene (red and green quay lights over water) before the saved or ?m= bench view takes over. Cause: mode starts as 'stack', the three environment runners are active before `await makeBench(gl)` returns, and their ResizeObserver paints. Fix: gate the runners' active() on a ready flag set just before the first setMode. fxlab/index.html only.

- [x] Cause found
- [x] Gate added
- [ ] Checked: /fxlab/, /fxlab/?m=ocean, /fxlab/?m=daytime show no Harbour frame
