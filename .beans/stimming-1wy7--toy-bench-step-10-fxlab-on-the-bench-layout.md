---
# stimming-1wy7
title: 'Toy bench step 10: fxlab on the Bench layout'
status: completed
type: task
priority: normal
created_at: 2026-12-08T21:27:15Z
updated_at: 2026-12-09T00:21:28Z
parent: stimming-ls6f
---

Plan step 10 (docs/plans/toybench.md). The Bench: header; picture left; a 340 px aside right with knob rows; on a phone, picture on top and aside under it. fxlab already loads accesslab/desk.css and uses the desk's bar, facts line, control grid and words; bring it to the Bench spec exactly and check 1280 x 800, 375 x 812 and 812 x 375. Kit styles stay in accesslab/desk.css (Tom, 2026-12-08, question D).

Done, waits on Tom's look: the Bench grid is now one kit part, .bench in accesslab/desk.css (picture left, a 340 px knob aside right, a 55 vh picture on a phone); fxlab's body carries the class and its own grid and 760 px media query are gone. Measured in the pane at 1280 x 800 (picture 940, aside 340, no sideways scroll), 375 x 812 (picture 447 on top, aside under) and 812 x 375. fxlab/AGENTS.md names the part. Plan step 10 is not marked done until Tom has looked.

Fix from Tom's look (2026-12-08): scrolling the knob panel hid a module's Run row (Play, Pause, Step) under the header. The Run rows now carry a `pin` class and stick at the top of the panel; `#benchCard` moved inside the panel's `.ctl` so the row can stick the whole way down, and an opaque band above it masks the scrolled strip. Checked in the pane: the row stays at the panel's top and Play stays clickable at every scroll position for film, jet, probe, glass, gobo, precip and fire; 375 x 812, 812 x 375 and 1280 x 800. fxlab/AGENTS.md says so.

Also from the look: fxlab never set `--top-h`, so when the header wrapped to two rows (89 px) the More menu and the module picker opened 29 px too high, over the header's tab row. It now measures the bar and sets `--top-h`, as the desk does; both popovers open 8 px under the header (checked at 817 px, 1280 x 800, 375 x 812, 812 x 375).

## Summary of Changes

Verified the landed Bench layout on the in-app pane at http://localhost:8000/fxlab/: the picture leads on the left, the knob aside stays on the right, the Run row remains reachable, the header sets --top-h, and the console is clean. The plan records Tom look on 2026-12-08. The responsive measurements were already recorded in this bean at 1280 x 800, 375 x 812 and 812 x 375. tests/toy-bench.test.mjs passes: 4 of 4.
