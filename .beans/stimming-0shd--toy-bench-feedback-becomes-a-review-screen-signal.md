---
# stimming-0shd
title: 'Toy bench: Feedback becomes a review screen, Signal and YAML move into More'
status: completed
type: task
created_at: 2026-12-13T07:11:26Z
updated_at: 2026-12-13T07:11:26Z
parent: stimming-0cau
---

Tom found the bench overwhelming (ADHD). Sketch approved 2026-12-12: docs/plans/toybench-wireframes.html.

- [x] Feedback: toy, verdict, tier, one note, Save & next toy
- [x] Feedback: triage and eight folds under one closed More checks
- [x] Feedback: views and links under More views
- [x] Tabs: Feedback, Icon, Intro, Share; Signal and YAML open from More
- [x] Icon tab: archive line in one row; older rounds folded, loaded on open
- [x] Docs
- [x] Check in the browser pane, commit and push

## Summary of Changes

- Feedback opens on the toy, four large verdict buttons, the tier (moved up from the catalog fold), one note and Save & next toy. The button saves, counts the toy for this sitting and opens the next one.
- Priority, effort, risk, GPU, shelf move, tags and the eight folds sit under one closed More checks. Split, Pin, Overview, Open tab, Preview and Blog bundle sit under More views. The icon column is gone; the Icon tab has the icons.
- The tab row is Feedback, Icon, Intro, Share. Signal and YAML open from More and join the row while open (`menu` in `desk.config.js`).
- Icon tab: a picked toy shows one archive line. A toy with no pick shows its newest round; the rest fold and load on open.
- Intro: the stage caps at 58vh, so the Play row and the verdict fit on one screen. Its Good / Fix row has a Verdict label and large words, as on Feedback.
- Share is unchanged: one action row and the card.
- More checks, closed, names only the sections this toy has filled in ("filled: triage · annex"), or says "nothing filled in".
- Final polish: Save & next toy is filled like the held tab, with a focus ring; the archive link uses the control style; the More views menu uses the popover radius token.
- Review clock: 3 min per toy, +2 S tier, +1 3D, +2 early (shelf number 30 or less, or alpha/concept); cap 7. Nudges: a toast at 1 min left and at time up, then every 2 min; the page title reads Move on; Save & next pulses (an outline under reduced motion). It runs on every tab and stops on a toy change.
