---
# stimming-d5im
title: 'Docs: fix stale lines the guide audit found'
status: completed
type: task
created_at: 2026-12-06T05:14:43Z
updated_at: 2026-12-06T05:14:43Z
parent: stimming-51dy
---

Tom, 2026-12-05: "Fix stale lines". The six stale lines listed in docs/guides/README.md.

- [x] docs/toy-dev-plan.md Ground rules
- [x] docs/plans/README.md Start a build
- [x] docs/plans/release-ready.md Bar v2 lines
- [x] docs/plans/ports.md Playwright check
- [x] docs/standards/code.md inline script line
- [x] docs/standards/process.md new-toy.mjs and npm test
- [x] docs/guides/README.md stale table

## Summary of Changes

- toy-dev-plan.md: the old Ground rules (Gabarito, the old bar, a GSAP hook in index.html, Playwright QA) go; a pointer to docs/guides/new-toy.md stays, with Tom's Look.
- plans/README.md: Start a build, the batch rules line, the Settings line and the QA lead now point to the guide, the bar spec and the in-app pane.
- plans/fidgets.md (active): its build prompt drops Ground rules and Bar v2.
- release-ready.md: items 7 and 14 name Signal Stim and bar-v3.md; the Bar v2 slot limits go, because bar-v3.md states none. Gabarito leaves the font list. "About 20 more toys" becomes a link to the shortlist.
- ports.md: the port check runs in the in-app pane.
- code.md: a new toy starts in src/main.ts.
- process.md: npm test and the scaffold script are named as still to come.
- guides/README.md: the stale-lines table goes; one line warns that done plans hold old names.
- Left as history: done plans and the dated audit rows in release-ready.md.
