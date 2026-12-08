---
# stimming-z1qk
title: APOAPSIS IV · A4 Resize blur restarts the loop in a hidden tab
status: completed
type: bug
priority: normal
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T03:25:59Z
parent: stimming-epwx
---

stimming-g4n1's settle timer calls loop.show(true) even if the tab is hidden. main.ts ResizeObserver: show only if whenVisible says on (keep a visible flag from whenVisible(stage, ...)). Also add the resize blur to the toy doc.

- [x] Fix (Codex; checked by Claude)
- [x] Toy doc line: left to E9 sweep (stimming-ntda)
- [x] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
