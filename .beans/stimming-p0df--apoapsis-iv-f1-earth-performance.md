---
# stimming-p0df
title: APOAPSIS IV · F1 Earth performance
status: todo
type: task
created_at: 2026-12-08T03:14:25Z
updated_at: 2026-12-08T03:14:25Z
parent: stimming-epwx
---

Nice to have. Profile Earth at rest, orbit and nearest with the in-app browser perf tools (no Playwright): frame time, GPU passes per layer (clouds, earthflow, storms, hurricanes, aurora, air, glow, DoF). Then smaller offscreen passes, skip invisible layers, stop hidden effects. Before/after here; Tom sees no change. Tom to name an fps target.

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
