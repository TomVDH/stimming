---
# stimming-c00h
title: 'Shared: move Window seat''s sky bake and cloud noise to shared/'
status: completed
type: task
priority: normal
created_at: 2026-12-07T05:34:19Z
updated_at: 2026-12-07T05:36:36Z
parent: stimming-3s8z
---

Tom (2026-12-06): "Move to shared/". Four other pages import window/sky.js and window/noise3d.js, so the Window seat port moves them first.

- [x] Move window/sky.js to shared/skybake.js, word for word (shared/sky.js exists)
- [x] Move window/noise3d.js to shared/cloudnoise.js, word for word
- [x] Update the imports: window/index.html, window/wing3.js, calaeno/index.html, railgun/celllab.html, ascent/looks.html, ascent/archive/looks.html
- [x] Fix comments and docs that name the old paths; add a shared/AGENTS.md row
- [x] Check: npm run check; console on window/, calaeno/, railgun/celllab.html, ascent/looks.html
- [x] Commit and push through tools/commit.sh

## Summary of Changes

- `window/sky.js` is now `shared/skybake.js`; `window/noise3d.js` is now `shared/cloudnoise.js`. No byte changed.
- Imports follow: `window/index.html` (preloads, imports, both worker bakes), `window/wing3.js`, `calaeno/index.html`, `railgun/celllab.html`, `ascent/looks.html`, `ascent/archive/looks.html`.
- Comments and plan lines name the new paths; `shared/AGENTS.md` has a row.
- Left as is: `docs/plans/typescript-complexity.md` (a dated snapshot), `docs/inventory-stack.json` and `fxlab/data.json` (audit output).
- Check: `npm run check` 54 projects, 0 errors. Window seat loads both files from `shared/` (200) and reaches first frame. Each of the four other pages resolves its import with the same exports. Calaeno loads with no console errors.
