---
# stimming-35am
title: 'APOAPSIS IV · J1 Bar v3 Settings: a collapsible Performance group'
status: completed
type: feature
priority: normal
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T08:17:24Z
parent: stimming-epwx
---

Tom: 'similar to the access options -- can we put a Performance expandable there too which we bring all of our default performance settings under there (we will expand this later)'.

SHARED: shared/signal.ts (Settings sheet near line 515, the Access group pattern: accHead, accRows, accOpen). Rule 3: Tom's yes before the edit.
1 Spec gains optional performance: rows (same shape as settings). Only toys that fill it get the group; all others unchanged.
2 Same pattern as Access: head button with glyph, 'Performance', caret; closed at start; aria-expanded; after the toy rows, before Site. Open state stored per toy.
3 Glyph: a 24 x 16 hairline gauge in the access idiom (shared/access.js), drafted on the icon workbench, Tom judges.
4 When a toy has the group, the site Quality row moves into it.
5 DESIGN.md and the bar doc say where a performance row belongs.

- [ ] Tom's yes
- [ ] Build; npm run check clean
- [ ] Star Chart and one plain toy unchanged
- [ ] Docs
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
