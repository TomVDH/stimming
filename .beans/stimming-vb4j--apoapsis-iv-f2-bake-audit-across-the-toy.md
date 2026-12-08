---
# stimming-vb4j
title: APOAPSIS IV · F2 Bake audit across the toy
status: todo
type: task
created_at: 2026-12-08T03:14:25Z
updated_at: 2026-12-08T03:14:25Z
parent: stimming-epwx
---

Nice to have. List per-frame noise and procedural sampling that could be baked offline and preloaded: aurora (stimming-y2w2), Earth cloud flow, gas-giant bands, stars, far-world looks. Each: GPU saving, MB, budget. Output child beans ranked by saving per MB.

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
