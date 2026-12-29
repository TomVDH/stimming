---
# stimming-e81p
title: 'Menu: dial centre on one label standard; Prutswerk wordmark one load in eight'
status: in-progress
type: task
created_at: 2026-12-15T02:25:40Z
updated_at: 2026-12-15T02:25:40Z
---

Tom, 2026-12-14: 'we will display the prutswerk titlemark 1/8 times'; 'clean up the look and layout of the dial, incl the displays inside: feels messy and non standardised'.

- [x] shared/footsteps.js: the wordmark reads Prutswerk one load in eight; ?mark=prutswerk forces it, any other ?mark stops it
- [x] Dial centre (shared/menu/dial.css): stage tag, series tag, Play, access flags and sound note share one label style (Slab 800, 0.14em); the stage tag and series mark a size up; Play back to a plain word button (Tom: 'not quite like any of the buttons we have'); gaps on one step
- [ ] Tom judges the dial centre
- [x] The dial's access flags are parked (hidden in dial.css); the footer button reads 'Reduced UI Motion' (dial.ts, pagefoot.js)
- [x] docs/menu.md updated
- [ ] Seen in the pane only before the footer rename: the pane ran at 6 frames a second after, so the dial timed out there
- [ ] A shared accessibility module (Tom: 'we need to establish a shared module'): scope not set; toy accessibility waits for a next round
- [x] The switch's own label is set in shared/motion.js: it reads 'Reduced UI Motion' there too
- [x] The pre-play gates are parked: GATES_PARKED in shared/access.js; shared/AGENTS.md says so
- [x] Frost: a longer fall-off, and it spreads out from the middle over 1.6 s on each pick (keyed on the title's unfurl class)
- [x] A faint hairline ring round the middle's content (`.sm-dial-mid::before`)
- [x] Series name, Beta box, title, motto and Play on one axis: the hex hangs left of the name; trailing tracking comes off the right pad. Pane, Planetarium: all within 0.1 px of the axis
- [ ] Tom judges frost, ring and alignment
- [x] Wordmark top centre with its cloud; tagline on one wide line, 'deny shareholder value' as plain text with the old 24 s colour sheen (Tom: 'retain old occasional colour oklch wave', 'integrate text as usual'; the flash box trial is out); the onnøzelaer chip bottom centre, a size down (Tom, 2026-12-14)
- [ ] Tom judges the header and foot; phone width not checked
- [x] Series page mock (`serieslab/series.html`): the screen's caption tidied. The name holds one line, the motto balances its lines, both end on one right edge, the dark pool is wider and softer (Tom, 2026-12-14: 'clean this part up')
- [ ] Tom judges the caption
- [x] Series page caption: the blur rise is out. The name and motto unfurl from the right edge in steps (0.24 s, the motto 0.1 s after) and fold back in steps before the words clear (Tom, 2026-12-14: 'entry and outro sloppy, not in line with Signal Stim')
- [ ] Tom judges the caption's entry and exit
- [x] Access icons (Light, Motion, Hands, Colour, Sound) parked in the intro and the dial through `FLAGS_PARKED` in `shared/access.js` (Tom, 2026-12-14: 'can we just park these for now out of the UI'). Best with sound, the hidden screen reader line and the desk keep theirs
- [ ] Redraw and rethink the access icons before they return (Tom)
