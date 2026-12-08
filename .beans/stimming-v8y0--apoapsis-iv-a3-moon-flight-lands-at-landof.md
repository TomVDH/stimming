---
# stimming-v8y0
title: APOAPSIS IV · A3 Moon flight lands at landOf
status: draft
type: bug
created_at: 2026-12-08T03:14:22Z
updated_at: 2026-12-08T03:14:22Z
parent: stimming-epwx
---

The flight chat's uncommitted planet-to-moon flight in main.ts sets z to HOME (0); every visit lands at landOf(id) (FIT_Z, stimming-5vd7). Relates to stimming-vh6d, stimming-q4zm.

- [ ] Tom names the owner
- [ ] Flight lands at landOf(id)
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
