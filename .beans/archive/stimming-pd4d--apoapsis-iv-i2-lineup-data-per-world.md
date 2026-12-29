---
# stimming-pd4d
title: APOAPSIS IV · I2 Lineup data per world
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T03:14:24Z
updated_at: 2026-12-14T20:13:36Z
parent: stimming-epwx
blocked_by:
    - stimming-wh6o
---


planetarium/src/ui/lineup.ts: per world its cameras and filters; per camera its wheel; sources in comments. Gaps against shared/probecam.ts noted for I5, not added. Test: every id exists in probecam.

- [ ] lineup.ts and test
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
