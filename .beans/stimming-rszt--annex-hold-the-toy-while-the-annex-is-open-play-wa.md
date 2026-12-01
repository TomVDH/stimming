---
# stimming-rszt
title: 'Annex: hold the toy while the annex is open; Play wakes it with no intro'
status: completed
type: task
priority: normal
created_at: 2026-11-30T18:54:40Z
updated_at: 2026-11-30T21:52:14Z
---

Tom, 2026-11-30: "just pause them and give them a nice blur overlay -- clicking on them reinstantiates them (no intro)".

- [x] Hold: stop the toy's animation frames, suspend its audio contexts, pause media (shared/annex.js)
- [x] shared/stim.js keeps a list of the page's audio contexts
- [x] The veil: a blur over the stage, no darkening, one Play control; the bar hides
- [x] Wake: reload at the top with no intro (shared/intro.js reads stimming.wake once)
- [x] Reduced motion: held once the stage has left the screen
- [x] docs/plans/annex.md

## Summary of Changes
The annex keeps the browser's own frame calls for itself and replaces the page's requestAnimationFrame with a no-op when it opens, so every frame-driven toy stops. Audio contexts made after stim.js loads are tracked by a thin subclass of AudioContext and suspended. The veil sits in the stage; a click sets the wake flag and reloads at the top; the intro removes itself on that load.
Checked on Pop field: held after the scroll down, the veil shows when scrolling back up, a click reloads at the top with no intro and the toy runs. Not checked: a toy with sound on (its audio context is suspended in code, not heard), a toy that runs on timers, a toy whose audio context was made before stim.js.

2026-11-30: Tom: the Play control was hard to click; relabel to Resume. Cause: the bar's layer (.sg-ui, z-index 6) and the old corners layer lay over the stage as siblings and took clicks. The veil now sits in the stage's frame at z-index 40, both layers hide while held, and the control reads Resume at 20 px. Checked on Pop field: the centre and a lower corner of the stage both hit the veil.

2026-11-30: Tom: resuming reloaded the toy, which broke the song preview. Resume now continues in place: the held frames wait in a list and run on, the suspended audio contexts and paused media resume, the veil goes; the toy is held again on each return to the annex. The no-intro flag in shared/intro.js is removed, as nothing sets it now. Checked on Pop field: the preview kept playing through hold and resume, no reload, frames back on the page's own function, held again on the next way down.
