---
# stimming-ku32
title: APOAPSIS IV · B1 First light hands over in place, keeping the probe lens
status: completed
type: feature
priority: normal
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T08:17:24Z
parent: stimming-epwx
---

Supersedes stimming-o9nf (its step list and rough edges are the starting map). Tom: 'the focal length change and auto orbit for some type of default position is annoying -- we can do better'. Tom, 2026-12-07: keep the probe lens.

Files: view/firstlight.ts, view/rig.ts, view/zoom.ts, main.ts, ui/bar.ts.
1 The probe picture dissolves in place; the pose stays the player's start. Delete turnBack and its 8 s swing.
2 The lens stays at the probe lens until the player first zooms; then it eases to the Settings lens while the distance compensates so the disc keeps its screen size.
3 One phase state: priming, gliding, holding, releasing, ready; bar, rail, card and moon labels read it instead of guessing.
4 Dev slider edits no longer cancel the intro midway.

- [ ] Build
- [ ] Tests: phase order; disc size held across the lens hand-off
- [ ] Tom judges live on Jupiter, Earth, Moon
- [ ] Toy doc
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.

## Progress

Tom, 2026-12-07: 'just ease in from the photo first light and leave it there -- the user can orbit -- we'll provide a ui hint'. Built: turnBack removed; after the fade the pose, roll and probe lens stay (held); the next world's prime releases them. Checked on Earth: lens 21, yaw -1.05 held 30 s after the intro. Still open: the phase state, the UI hint, Tom's live check.
