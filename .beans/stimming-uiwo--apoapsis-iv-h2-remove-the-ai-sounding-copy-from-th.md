---
# stimming-uiwo
title: APOAPSIS IV · H2 Remove the AI-sounding copy from the card and articles
status: todo
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-14T20:13:28Z
parent: stimming-epwx
---


Tom: 'and an AI desloppification'.
Files: planetarium/src/facts.ts, planetarium/src/articles.ts (text, fun facts, alt, names). Load the articulate skill.
Flag: forced wonder, sets of three, filler openers, phrasing repeated across worlds, unsourced superlatives, em dashes. Rewrite plain, specific, sourced; rows stay numbers and units in one format. Facts unchanged; check a number only where unsure; nothing changes without a source. Another chat has an uncommitted Callisto entry in articles.ts: commit only your hunks.

- [ ] Jupiter as the worked example; Tom approves the voice
- [ ] The rest, a few worlds per session
- [ ] Committed and pushed per batch

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
