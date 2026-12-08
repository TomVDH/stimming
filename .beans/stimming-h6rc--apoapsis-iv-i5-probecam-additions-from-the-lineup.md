---
# stimming-h6rc
title: APOAPSIS IV · I5 probecam additions from the lineup
status: draft
type: task
created_at: 2026-12-08T03:14:24Z
updated_at: 2026-12-08T03:14:24Z
parent: stimming-epwx
---

SHARED shared/probecam.ts: bands, wheels or camera sets I2 found missing. List other toys using probecam and check they do not change. Absorbs stimming-i0va (Apollo look retune), same file. Tom's yes first.

- [ ] Tom's yes
- [ ] Edit; other toys checked
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
