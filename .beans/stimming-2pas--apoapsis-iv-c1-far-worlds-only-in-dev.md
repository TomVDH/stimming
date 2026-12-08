---
# stimming-2pas
title: APOAPSIS IV · C1 Far worlds only in dev
status: todo
type: task
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T03:14:23Z
parent: stimming-epwx
---

Tom: 'hide the far worlds unless on dev mode'; dev = the ?dev URL flag (shared/signal.ts uses URLSearchParams has('dev')) or Dev settings.
ui/bar.ts world tray, roster and cycling filter isFar ids unless dev; a stored far world boots on Earth.

- [ ] Build; Tom checks with and without ?dev
- [ ] Toy doc
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
