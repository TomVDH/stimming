---
# stimming-ipgb
title: 'Footer: Steps glow trial on menu, chrome pages and annex'
status: in-progress
type: task
priority: normal
created_at: 2026-12-15T01:08:31Z
updated_at: 2026-12-15T01:16:26Z
---

Tom, 2026-12-14: 'the steps rainbow glow is nice -- can we try that as our default footer for the site as well -- on main and toy and attr and series pages'. Trial behind ?foot=steps: shared/footsteps.js sets html[data-foot=steps] and adds the rules; the menu's dial and shared/pagefoot.js import it. The WebGL cloud hides; hard bands in the dial's three hues rise from the foot.

- [x] shared/footsteps.js, imported by shared/menu/dial.ts and shared/pagefoot.js
- [ ] Tom judges the trial
- [ ] On his yes: make it the default, remove the flag, fix DESIGN.md and docs/menu.md

- [x] Bands lower (24vh, 200 px at most) and in the wordmark's nine hues (Tom: 'a little lower', 'the stimmings colours')
- [x] ?mark=prutswerk: the wordmark shows Prutswerk, each letter keeping its hue, weight and tilt (Tom: 'trial the dutch name prutswerk wordmark'); the page title, the screen-reader name and the menu's boot wordmark still say Stimmings

- [x] The bands follow the pointer (a light under it, full there and 40 % away), sit lower (20vh, 170 px at most), run fainter (0.4), and dip under the dial in rings round its centre while no sheet is open (Tom: 'responsive to the cursor', 'fainter', 'placed downward', 'still convex shape for as long as the dial is up')
- [x] Prutswerk decided (Tom, 2026-12-14): one load in eight, live; see stimming-e81p
- [ ] The Steps foot stays a trial behind ?foot=steps until Tom judges it
