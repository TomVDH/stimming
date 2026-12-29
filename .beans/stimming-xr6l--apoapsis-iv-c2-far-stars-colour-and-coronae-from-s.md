---
# stimming-xr6l
title: 'APOAPSIS IV · C2 Far stars: colour and coronae from Star Chart bakes'
status: draft
type: feature
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-14T20:13:40Z
parent: stimming-epwx
---


Tom: 'better colouring and coronae (re-use the bakes from the star chart) to increase atmosphere'.
Read starchart/src/bake.ts and sun.ts; copy the needed baked textures into planetarium/ (no shared move without Tom's yes); wire into world/star/ (see stimming-m52e); colour by temperature via star/planck.ts; preload with boot maps; size budget. WASP-12 first, then the rest.

- [ ] Tom's yes
- [ ] WASP-12; Tom judges
- [ ] Others
- [ ] Credits, toy doc
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
