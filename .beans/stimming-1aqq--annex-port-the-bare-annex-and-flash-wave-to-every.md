---
# stimming-1aqq
title: 'Annex: port the bare annex and Flash wave to every toy page'
status: in-progress
type: task
priority: normal
created_at: 2026-11-30T09:14:49Z
updated_at: 2026-11-30T09:21:07Z
---

Tom, 2026-11-30: "Yes, port it". The shared shell gives every toy page an annex under the stage: the Flash wave transition, the title Intro, again with the series line, and one line, "Musings are always around the corner somewhere....". No content parts yet. Source: accesslab/panels/annex.js and docs/plans/annex.md.

- [x] Read the shell: page build, the parked section.about, the bar's About hook
- [x] shared/annex.js and shared/annex.css: wave, title, bare page
- [x] Wire into the shell for every toy
- [ ] Reduced motion: a plain scroll, no wave
- [x] No per-frame work at rest; the toy stops when the annex covers it
- [x] Check on Pin art and Pop field
- [x] Docs: docs/plans/annex.md, DESIGN.md if a line turns false

2026-11-30: built. The wave ends in a coarse emblem that sharpens to the real one (Tom asked for this during the port). Checked in the pane on Pin art and Pop field: stills at 60%, 95% and 100% of the scroll, the landing frames, the rest state. Not checked: reduced motion, the smooth scroll of About and Back (the pane does not run it), any other toy, a narrow window, motion as a whole. The reduced motion item stays open until it is checked. Follow-ups: the series icon; pins/index.html still has the pilot rule .about { display: grid; }.
