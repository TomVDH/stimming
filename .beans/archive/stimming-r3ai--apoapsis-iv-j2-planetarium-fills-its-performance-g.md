---
# stimming-r3ai
title: APOAPSIS IV · J2 Planetarium fills its Performance group
status: completed
type: task
priority: normal
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T08:17:25Z
parent: stimming-epwx
blocked_by:
    - stimming-35am
---

ui/bar.ts: move Motion and Detail into performance; Lens and Card backdrop stay (they change the look, not the cost). Same ids, so stored choices hold.

- [ ] Move rows
- [ ] Tom judges live
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
