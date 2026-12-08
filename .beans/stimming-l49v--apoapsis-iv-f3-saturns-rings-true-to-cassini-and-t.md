---
# stimming-l49v
title: APOAPSIS IV · F3 Saturn's rings true to Cassini, and the Daphnis showcase
status: todo
type: feature
created_at: 2026-12-08T03:14:25Z
updated_at: 2026-12-08T03:14:25Z
parent: stimming-epwx
---

Nice to have. Tom: 'redo saturns ring so they are representative of the truth'. world/ringdata.ts is Cassini-based: a fidelity pass. Board of ~8 Cassini photos (lit and unlit side, high and low phase, shadows both ways, Cassini Division, Encke and Keeler gaps, F ring, spokes); compare colour per ring, unlit-side brightness, forward scatter, shadows, gap edges. One fix per session, then the Daphnis cut against its photo. Ties to stimming-pgbj.

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
