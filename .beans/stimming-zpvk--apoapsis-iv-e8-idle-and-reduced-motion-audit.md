---
# stimming-zpvk
title: APOAPSIS IV · E8 Idle and reduced-motion audit
status: todo
type: task
created_at: 2026-12-08T03:14:25Z
updated_at: 2026-12-08T03:14:25Z
parent: stimming-epwx
---

Confirm no per-frame work at rest (shellFade loop, exposure, resize blur) and prefers-reduced-motion everywhere. Rule 10.

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.

## Report, 2026-12-23

Report: https://claude.ai/artifact/9YCozQomoAJeMFCBfKigAk (Planetarium idle section). Passes: 0 draw calls at rest and under reduced motion (headless, software WebGL2, sound off). One minor item: `world/star/surface.ts` runs on the wall clock, not the loop's pace. WebGPU not checked. Nothing fixed.
