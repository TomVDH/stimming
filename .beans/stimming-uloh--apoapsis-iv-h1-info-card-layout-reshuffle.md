---
# stimming-uloh
title: APOAPSIS IV · H1 Info card layout reshuffle
status: draft
type: task
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T03:14:23Z
parent: stimming-epwx
---

Tom: 'for the info card -- we need a small layout reshuffle'.
The card is shared/catalog/card.ts and card.css (Star Chart is the reference); Planetarium feeds it from ui/info.ts and facts.ts (CARD_ROWS, compareRow, figure, symbol).
Steps: list the card's parts and order; Tom marks what moves; if kit options suffice it stays in Planetarium, else a shared bean and his yes, checking Star Chart does not change.

- [ ] Parts list here
- [ ] Tom's markup
- [ ] Build; Tom judges live
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
