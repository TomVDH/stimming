---
# stimming-rrs8
title: 'Accesslab: add Signal Stim style kitchen sink page'
status: completed
type: task
priority: normal
created_at: 2026-12-05T20:04:00Z
updated_at: 2026-12-13T05:57:51Z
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
- [x] Parent to stimming-wr49 once PR 132 merges
- [x] Tom signs off the look

## Live check (2026-12-05)

- 8 s idle leave works. The live bar lands, then goes off about 8 s later.
- ?hoverentry runs on the third stage. The beat reads 1.3, 0.95, 1, then split 14 % and 50 %.
- ?hoverentry: the fill ends empty while the pointer stays. The last frame is split 50 %.
- ?hoverentry: the 1.3 frame does not show. The 0.1 s clip-path transition still opens the clip.
- Both causes are in shared/signal.css. A fix needs its own bean and Tom's yes.

## Parked

Parked 2026-12-06, docs/plans/equalize.md. The look sign-off moves to stimming-yp39, which rebuilds this page as a judging bench.

## Parked for review (Tom, 2026-12-12)

Tom: "Get this wrapped with a kitchen sink for us to review later." The bench is ready at http://localhost:8000/accesslab/?tab=signal (views: Parts, Live, Sheets, Gates, Annex, Type and ink). Rebuilt as a judging bench under stimming-yp39. Only Tom's look sign-off remains.

## Summary of Changes

accesslab/signal.html shows every Signal Stim part live: parts, live bar and beats, sheets, gates, annex, type and ink. It lives in the desk's Signal tab. Tom, 2026-12-12: "It's decent". Follow-ups (own page, UX and layout flow) moved to a new bean.
