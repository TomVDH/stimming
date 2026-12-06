---
# stimming-rrs8
title: 'Accesslab: add Signal Stim style kitchen sink page'
status: in-progress
type: task
priority: normal
created_at: 2026-12-05T20:04:00Z
updated_at: 2026-12-06T04:45:00Z
parent: stimming-wr49
---

Add accesslab/signal.html (linked in desk.config.js beside Access kit and Type trials) showing all Signal Stim and shell surfaces live side by side so new overlays and UI changes can be judged against house style.

- [x] Build accesslab/signal.html with live toy ink switcher, tokens/type specimen, real mounted Signal Stim bar & sheets, side-by-side gates/overlays (access gate, mobile notice, Lab gate, intro beats), and annex/shell chrome
- [x] Link Signal kit in accesslab/desk.config.js and update docs/plans/access.md
- [x] Run npm run check and node --test tests/toy-bench.test.mjs tests/access-calm.test.mjs
- [x] Verify live rendering in Playwright screenshots and open at http://localhost:8000/accesslab/signal.html

## Rework (Tom, 2026-12-05)

- [x] Remove bordered cards and prose notes; labels and hairlines only
- [x] Every control uses the real ::after difference flash
- [x] Hover section: word flash, squircle and diamond after //, ?hoverentry, focus ink bar, held pick
- [x] Beats section: replayable land, 8 s leave, sheet wipe, way back, tray, live bar
- [x] Gates and intro previews in shadow roots so the live bar lands
- [x] Toy ink stepper from toys.json
- [ ] Parent to stimming-wr49 once PR 132 merges
- [ ] Tom signs off the look
