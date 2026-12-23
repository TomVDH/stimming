---
# stimming-qzk5
title: APOAPSIS IV · E7 Size and load budget check
status: todo
type: task
created_at: 2026-12-08T03:14:24Z
updated_at: 2026-12-08T03:14:24Z
parent: stimming-epwx
---

Total MB per world and boot preload time against AGENTS.md rule 12 (2.5 / 5 MB). Table here; flag offenders.

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.

## Report, 2026-12-23

Report: https://claude.ai/artifact/9YCozQomoAJeMFCBfKigAk (Planetarium size section). One visit downloads about 15.7 MB (13.5 MB compressed), maps 12.7 MB; over the 10 MB S tier ceiling. Offender: 29 of 30 maps load on every visit. Measured headless in the cloud; load time on real hardware not measured.
