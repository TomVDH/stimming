---
# stimming-wq64
title: APOAPSIS IV · I4 Filter icons redone
status: todo
type: task
created_at: 2026-12-08T03:14:24Z
updated_at: 2026-12-08T03:14:24Z
parent: stimming-epwx
---

Drawn, not masked. Shape says the kind, colour says the band: narrow = line, broad = filled disc, composite = three overlapping discs, IR = heat ring, UV = dotted outer ring, radar = wave. Short labels stay; long names on hover. Icon workbench batches (icons/AGENTS.md); Tom judges.

- [ ] Workbench batch; Tom judges
- [ ] Into ui/bar.ts
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
