---
# stimming-3glm
title: APOAPSIS IV · A1 Far worlds vanish when their star crests just out of view
status: todo
type: bug
created_at: 2026-12-08T03:14:22Z
updated_at: 2026-12-08T03:14:22Z
parent: stimming-epwx
---

Tom: 'On some exoplanets, the objects are close to the star -- when cresting the star ever so slightly out of view, they disappear from the render fully'.

Files: main.ts (near/far block near camera.far = Math.max(2000, 2 * d)), view/view.ts (NEAR_GAP), world/far.ts, world/locked.ts, world/outflow.ts.
Suspects in order: 1 the near plane sized from the wrong body, so a world close to its star falls in front of it; 2 a wrong bounding sphere (egg axes, outflow mesh) culls the globe; 3 light or visibility tied to the star being on screen.
Steps: on WASP-12b and KELT-9b log camera.near, camera.far, eye-to-world distance and globe group visibility while turning the star out of frame. Fix the cause; no blanket frustumCulled = false.

- [ ] Cause found and written here
- [ ] Fix; all four far worlds stay drawn through a full turn
- [ ] Jupiter intro (NEAR_GAP) and Callisto view (shellFade) still clean
- [ ] Test if the near-plane maths becomes a pure function
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
