---
# stimming-rno8
title: APOAPSIS IV · C3 Dynamic exposure and glare
status: draft
type: feature
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T03:14:23Z
parent: stimming-epwx
---

Tom: 'a dynamic HDR / light balancing effect with these things to convey brightness and closeness'.
view/post.ts: mean luminance from glow.ts mips, eased exposure over 0.5 to 1 s; star bloom scaled by its angular size. Clamp so solar-system worlds do not pump; idle does no work; reduced motion snaps. No new library.

- [ ] Tom's yes
- [ ] Build; Tom judges on KELT-9b and Earth
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
