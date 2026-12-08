---
# stimming-wh6o
title: APOAPSIS IV · I1 Camera and filter UX design
status: todo
type: task
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T03:14:23Z
parent: stimming-epwx
---

Tom: 'a better solution for the optical filters and the probe camera filters ... make their UX a bit more useful so we are not tabbing thru a massive list'.
Builds on other chats' work: stimming-p7lf (Camera ribbon beside Filter, in progress) and stimming-b0ca (shared tray: expandable parents with inline children, in progress); a camera could be a parent with its filters as children. Read both first; do not redo them.
Today: Camera tray = 21 cameras (shared/probecam.ts); Filter tray = ~23 bands in BAND_GROUPS (ui/bar.ts) plus More.
Proposal: 1 'Here' first: cameras that flew to this world and filters they used; Show all for the grouped list. 2 Picking a camera narrows filters to its wheel. 3 Shots: one tap sets camera, filter, pose of a famous real image (from the First-light list). 4 F/P cycle within Here; Shift+F/P the full list.
Data: per world, the cameras that flew and their filter wheels, from PDS instrument pages; table here.

- [ ] Data table; Tom checks
- [ ] Tom picks among 1 to 4; wireframe marked
- [ ] Child beans updated

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.

## Decision

Tom, 2026-12-07: 'Nested: camera > filters'. Each camera in the tray expands inline to its own filter wheel, on the shared expandable tray (stimming-b0ca). Lineup data: Gemini, gemini-2 brief.
